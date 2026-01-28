const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for all origins (needed for web app to call this API)
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ status: 'Relay Race Python Executor is running!' });
});

// Python code execution endpoint
app.post('/execute', async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'No code provided' });
  }

  // Set timeout for code execution (10 seconds max)
  const timeout = 10000;
  let timeoutHandle;

  const python = spawn('python3', ['-c', code]);
  let output = '';
  let errorOutput = '';

  // Capture stdout
  python.stdout.on('data', (data) => {
    output += data.toString();
  });

  // Capture stderr
  python.stderr.on('data', (data) => {
    errorOutput += data.toString();
  });

  // Handle completion
  python.on('close', (code) => {
    clearTimeout(timeoutHandle);
    
    if (code === 0) {
      // Success
      res.json({ 
        success: true, 
        output: output || '(No output)',
        executionTime: new Date().toISOString()
      });
    } else {
      // Python error
      res.json({ 
        success: false, 
        error: errorOutput || 'Unknown error',
        output: output
      });
    }
  });

  // Handle errors
  python.on('error', (err) => {
    clearTimeout(timeoutHandle);
    res.status(500).json({ 
      success: false, 
      error: `Failed to execute Python: ${err.message}` 
    });
  });

  // Set timeout
  timeoutHandle = setTimeout(() => {
    python.kill();
    res.status(408).json({ 
      success: false, 
      error: 'Code execution timed out (10 second limit)' 
    });
  }, timeout);
});

app.listen(PORT, () => {
  console.log(`Python executor server running on port ${PORT}`);
});
