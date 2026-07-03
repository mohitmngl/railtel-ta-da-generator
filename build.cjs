const { spawn } = require('child_process');
const path = require('path');

const nodeDir = 'C:\\Users\\aryan\\.local\\node\\node-v22.15.0-win-x64';
const viteCmd = 'C:\\Users\\aryan\\.mario-agent\\workspaces\\mario-workspace\\sessions\\260629-pearl-meteor\\railtel-tada\\node_modules\\.bin\\vite.cmd';
const projDir = 'C:\\Users\\aryan\\.mario-agent\\workspaces\\mario-workspace\\sessions\\260629-pearl-meteor\\railtel-tada';

const env = {
  ...process.env,
  PATH: nodeDir + ';' + (process.env.PATH || '')
};

const child = spawn('cmd.exe', ['/c', 'set', 'PATH=' + nodeDir + ';%PATH%', '&&', viteCmd, 'build'], {
  cwd: projDir,
  stdio: 'inherit',
  env,
  shell: true
});

child.on('exit', (code) => {
  console.log('Exit code:', code);
  process.exit(code || 0);
});
