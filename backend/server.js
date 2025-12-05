const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const util = require('util');
const os = require('os');
const si = require('systeminformation');

const execPromise = util.promisify(exec);

let psList;
(async () => {
  psList = (await import('ps-list')).default;
})();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const SERVER_PID = process.pid;

const PROTECTED_PROCESSES = [
  'system',
  'kernel_task',
  'launchd',
  'systemd',
  'init',
  'csrss.exe',
  'wininit.exe',
  'services.exe',
  'lsass.exe',
  'smss.exe'
];

/**
 * Get detailed process information using systeminformation
 */
async function getDetailedProcessInfo() {
  try {
    const processes = await si.processes();
    const processMap = {};

    processes.list.forEach(proc => {
      processMap[proc.pid] = {
        memory: proc.mem || 0,
        cpu: proc.cpu || 0,
        memVsz: proc.memVsz || 0,
        memRss: proc.memRss || 0
      };
    });

    return processMap;
  } catch (error) {
    console.error('Error getting process details:', error.message);
    return null;
  }
}

/**
 * Convert bytes to megabytes
 */
function bytesToMB(bytes) {
  if (!bytes || isNaN(bytes) || bytes === 0) {
    return '0.00';
  }
  if (bytes < 10000) {
    return parseFloat(bytes).toFixed(2);
  }
  return (bytes / (1024 * 1024)).toFixed(2);
}

/**
 * Check if a process is protected
 */
function isProtectedProcess(processName, pid) {
  if (pid === SERVER_PID) {
    return true;
  }
  
  const nameLower = processName.toLowerCase();
  return PROTECTED_PROCESSES.some(protected => 
    nameLower.includes(protected.toLowerCase())
  );
}

/**
 * GET /processes
 * Returns list of all running processes sorted by CPU usage
 */
app.get('/processes', async (req, res) => {
  try {
    if (!psList) {
      return res.status(503).json({
        success: false,
        error: 'Service starting',
        message: 'Process list module is still loading. Please try again in a moment.'
      });
    }

    const processes = await psList();
    
    const detailedInfo = await getDetailedProcessInfo();
    
    const formattedProcesses = processes
      .map(proc => {
        let cpu = 0;
        let memory = proc.memory || 0;

        if (detailedInfo && detailedInfo[proc.pid]) {
          cpu = detailedInfo[proc.pid].cpu || 0;
          memory = (detailedInfo[proc.pid].memRss || detailedInfo[proc.pid].memory || 0) * 1024;
        }

        return {
          pid: proc.pid,
          name: proc.name,
          cpu: parseFloat(cpu).toFixed(2),
          memory: bytesToMB(memory),
          cmd: proc.cmd || proc.name,
          protected: isProtectedProcess(proc.name, proc.pid)
        };
      })
      .sort((a, b) => parseFloat(b.cpu) - parseFloat(a.cpu));

    res.json({
      success: true,
      count: formattedProcesses.length,
      processes: formattedProcesses
    });
  } catch (error) {
    console.error('Error fetching processes:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch processes',
      message: error.message
    });
  }
});

/**
 * POST /kill
 * Terminates a process by PID
 * Body: { "pid": number }
 */
app.post('/kill', async (req, res) => {
  const { pid } = req.body;

  if (!pid || typeof pid !== 'number') {
    return res.status(400).json({
      success: false,
      error: 'Invalid PID',
      message: 'PID must be a valid number'
    });
  }

  if (pid === SERVER_PID) {
    return res.status(403).json({
      success: false,
      error: 'Cannot kill server process',
      message: `PID ${pid} is the task manager server`
    });
  }

  try {
    if (!psList) {
      return res.status(503).json({
        success: false,
        error: 'Service starting',
        message: 'Process list module is still loading. Please try again in a moment.'
      });
    }

    const processes = await psList();
    const targetProcess = processes.find(p => p.pid === pid);

    if (!targetProcess) {
      return res.status(404).json({
        success: false,
        error: 'Process not found',
        message: `No process found with PID ${pid}`
      });
    }

    if (isProtectedProcess(targetProcess.name, pid)) {
      return res.status(403).json({
        success: false,
        error: 'Protected process',
        message: `Cannot kill system process: ${targetProcess.name}`
      });
    }

    const platform = process.platform;
    let killCommand;

    if (platform === 'win32') {
      killCommand = `taskkill /PID ${pid} /T /F`;
    } else {
      try {
        process.kill(pid, 'SIGTERM');
        
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const stillRunning = processes.some(p => p.pid === pid);
        if (stillRunning) {
          process.kill(pid, 'SIGKILL');
        }

        return res.json({
          success: true,
          message: `Process ${targetProcess.name} (PID: ${pid}) terminated successfully`,
          pid,
          processName: targetProcess.name
        });
      } catch (killError) {
        killCommand = `kill -9 ${pid}`;
      }
    }

    if (killCommand) {
      await execPromise(killCommand);
    }

    res.json({
      success: true,
      message: `Process ${targetProcess.name} (PID: ${pid}) terminated successfully`,
      pid,
      processName: targetProcess.name
    });

  } catch (error) {
    console.error('Error killing process:', error);
    
    if (error.message.includes('ESRCH') || error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'Process not found',
        message: 'Process may have already terminated'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to kill process',
      message: error.message
    });
  }
});

/**
 * GET /health
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'running',
    serverPid: SERVER_PID,
    platform: process.platform,
    uptime: process.uptime()
  });
});

app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log('🚀 Task Manager Backend Server');
  console.log('='.repeat(50));
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🆔 Server PID: ${SERVER_PID}`);
  console.log(`💻 Platform: ${process.platform}`);
  console.log('='.repeat(50));
  console.log('\nAvailable endpoints:');
  console.log(`  GET  /processes - List all processes`);
  console.log(`  POST /kill      - Kill a process`);
  console.log(`  GET  /health    - Health check`);
  console.log('='.repeat(50));
});