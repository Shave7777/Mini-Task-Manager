import React, { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'http://localhost:5000' 
  : '';

function App() {
  const [processes, setProcesses] = useState([]);
  const [filteredProcesses, setFilteredProcesses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activityLog, setActivityLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [sortConfig, setSortConfig] = useState({ key: 'cpu', direction: 'desc' });
  const [theme, setTheme] = useState('dark');
  const [isPageLoaded, setIsPageLoaded] = useState(false);
  
  const prevProcessesRef = useRef({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('taskManagerTheme', theme);
    setIsPageLoaded(true);
  }, [theme]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('taskManagerTheme');
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const addLog = useCallback((message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = {
      id: Date.now() + Math.random(),
      timestamp,
      message,
      type
    };
    setActivityLog(prev => [logEntry, ...prev].slice(0, 100));
  }, []);

  const checkBackend = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      const data = await response.json();
      if (data.success) {
        setBackendStatus('connected');
        addLog('✓ Connected to backend server', 'success');
        return true;
      }
    } catch (err) {
      setBackendStatus('disconnected');
      setError('Cannot connect to backend server. Make sure it is running on port 5000.');
      addLog('✗ Backend server not reachable', 'error');
      return false;
    }
  }, []);

  const fetchProcesses = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/processes`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();

      if (data.success) {
        const newPrevProcesses = {};
        data.processes.forEach(proc => {
          newPrevProcesses[proc.pid] = {
            cpu: proc.cpu,
            memory: proc.memory
          };
        });
        prevProcessesRef.current = newPrevProcesses;

        setProcesses(data.processes);
        setError(null);
        setLastUpdate(new Date());
        
        if (loading) {
          addLog(`Loaded ${data.count} processes`, 'success');
          setLoading(false);
        }
      } else {
        throw new Error(data.error || 'Failed to fetch processes');
      }
    } catch (err) {
      console.error('Error fetching processes:', err);
      setError(`Failed to fetch processes: ${err.message}. Is the backend server running?`);
      addLog(`Error: ${err.message}`, 'error');
      setLoading(false);
      setBackendStatus('disconnected');
    }
  }, [loading]);

  const killProcess = async (pid, processName) => {
    const confirmed = window.confirm(
      `⚠️ TERMINATE PROCESS\n\n` +
      `Process: ${processName}\n` +
      `PID: ${pid}\n\n` +
      `This action cannot be undone and may cause system instability.\n\n` +
      `Are you sure you want to continue?`
    );

    if (!confirmed) {
      return;
    }

    try {
      addLog(`Attempting to kill ${processName} (PID: ${pid})...`, 'warning');
      
      const response = await fetch(`${API_BASE_URL}/kill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pid }),
      });

      const data = await response.json();

      if (data.success) {
        addLog(`✓ Successfully killed ${processName} (PID: ${pid})`, 'success');
        fetchProcesses();
      } else {
        throw new Error(data.message || data.error || 'Failed to kill process');
      }
    } catch (err) {
      console.error('Error killing process:', err);
      addLog(`✗ Failed to kill ${processName}: ${err.message}`, 'error');
    }
  };

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredProcesses(processes);
    } else {
      const term = searchTerm.toLowerCase();
      const filtered = processes.filter(proc =>
        proc.name.toLowerCase().includes(term) ||
        proc.pid.toString().includes(term) ||
        proc.cmd.toLowerCase().includes(term)
      );
      setFilteredProcesses(filtered);
    }
  }, [searchTerm, processes]);

  const sortProcesses = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortedProcesses = () => {
    const sorted = [...filteredProcesses].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'pid' || sortConfig.key === 'cpu' || sortConfig.key === 'memory') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      } else {
        aValue = String(aValue).toLowerCase();
        bValue = String(bValue).toLowerCase();
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
    return sorted;
  };

  const getSortIndicator = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return ' ⇅';
    }
    return sortConfig.direction === 'asc' ? ' ▲' : ' ▼';
  };

  useEffect(() => {
    const initialize = async () => {
      const isConnected = await checkBackend();
      if (isConnected) {
        fetchProcesses();
      }
    };

    initialize();

    const interval = setInterval(() => {
      if (backendStatus === 'connected') {
        fetchProcesses();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);
  
  useEffect(() => {
    if (backendStatus === 'connected' && processes.length === 0) {
      fetchProcesses();
    }
  }, [backendStatus]);

  const clearLog = () => {
    setActivityLog([]);
    addLog('Activity log cleared', 'info');
  };

  return (
    <div className={`App ${isPageLoaded ? 'fade-in' : ''}`}>
      {}
      <header className="app-header">
        <div className="header-left">
          <div className="logo-container">
            <span className="logo-icon">⚡</span>
            <h1>Task Manager Pro</h1>
          </div>
          <span className={`status-badge ${backendStatus}`}>
            <span className="status-dot"></span>
            {backendStatus === 'connected' && 'Connected'}
            {backendStatus === 'disconnected' && 'Disconnected'}
            {backendStatus === 'checking' && 'Connecting...'}
          </span>
        </div>
        
        <div className="header-right">
          {lastUpdate && (
            <div className="update-info">
              <span className="update-label">Last Update</span>
              <span className="update-time">{lastUpdate.toLocaleTimeString()}</span>
            </div>
          )}
          <div className="process-counter">
            <span className="counter-number">{filteredProcesses.length}</span>
            <span className="counter-label">/ {processes.length} Processes</span>
          </div>
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      {}
      <div className="main-content">
        {}
        <div className="search-section slide-up">
          <div className="search-container">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search by process name, PID, or command..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button className="clear-search" onClick={() => setSearchTerm('')}>
                ✕
              </button>
            )}
          </div>
          <button onClick={fetchProcesses} className="refresh-btn">
            <span className="refresh-icon">🔄</span>
            Refresh
          </button>
        </div>

        <div className="dashboard-grid">
          {}
          <div className="process-panel slide-up">
            <div className="panel-header">
              <h2>Running Processes</h2>
              <span className="panel-badge">{getSortedProcesses().length} items</span>
            </div>

            {error && (
              <div className="error-alert">
                <span className="alert-icon">⚠️</span>
                <span className="alert-message">{error}</span>
                <button onClick={() => checkBackend().then(() => fetchProcesses())} className="alert-action">
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading processes...</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="process-table">
                  <thead>
                    <tr>
                      <th onClick={() => sortProcesses('pid')} className="sortable">
                        PID{getSortIndicator('pid')}
                      </th>
                      <th onClick={() => sortProcesses('name')} className="sortable">
                        Process Name{getSortIndicator('name')}
                      </th>
                      <th onClick={() => sortProcesses('cpu')} className="sortable">
                        CPU %{getSortIndicator('cpu')}
                      </th>
                      <th onClick={() => sortProcesses('memory')} className="sortable">
                        Memory (MB){getSortIndicator('memory')}
                      </th>
                      <th onClick={() => sortProcesses('cmd')} className="sortable">
                        Command{getSortIndicator('cmd')}
                      </th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getSortedProcesses().length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-state">
                          {searchTerm ? (
                            <>
                              <span className="empty-icon">🔍</span>
                              <p>No processes found matching "{searchTerm}"</p>
                            </>
                          ) : (
                            <>
                              <span className="empty-icon">📋</span>
                              <p>No processes available</p>
                            </>
                          )}
                        </td>
                      </tr>
                    ) : (
                      getSortedProcesses().map((proc) => (
                        <tr key={proc.pid} className={`${proc.protected ? 'protected' : ''}`}>
                          <td className="pid-cell">{proc.pid}</td>
                          <td className="name-cell">
                            <span className="process-name">{proc.name}</span>
                            {proc.protected && <span className="protected-badge">🔒</span>}
                          </td>
                          <td className="cpu-cell">
                            <span className="metric-value">{proc.cpu}%</span>
                          </td>
                          <td className="memory-cell">
                            <span className="metric-value">{proc.memory}</span>
                          </td>
                          <td className="cmd-cell" title={proc.cmd}>{proc.cmd}</td>
                          <td className="action-cell">
                            <button
                              onClick={() => killProcess(proc.pid, proc.name)}
                              className="kill-btn"
                              disabled={proc.protected}
                              title={proc.protected ? 'Protected system process' : 'Terminate process'}
                            >
                              {proc.protected ? '🔒' : '⚠️'} Kill
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {}
          <div className="activity-panel slide-up">
            <div className="panel-header">
              <h2>Activity Log</h2>
              <button onClick={clearLog} className="clear-btn">
                Clear
              </button>
            </div>
            <div className="activity-log">
              {activityLog.length === 0 ? (
                <div className="empty-log">
                  <span className="empty-icon">📝</span>
                  <p>No activity yet</p>
                  <span className="empty-hint">Actions will appear here</span>
                </div>
              ) : (
                activityLog.map((log) => (
                  <div key={log.id} className={`log-entry log-${log.type}`}>
                    <span className="log-time">{log.timestamp}</span>
                    <span className="log-message">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {}
      <footer className="app-footer">
        <p>⚠️ Warning: Terminating system processes may cause instability. Protected processes cannot be killed.</p>
      </footer>
    </div>
  );
}

export default App;