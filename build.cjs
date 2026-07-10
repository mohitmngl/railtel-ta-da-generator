const { spawn } = require('child_process');
const path = require('path');

const nodeDir = path.dirname(process.execPath);
const viteCmd = path.join(__dirname, 'node_modules', '.bin', 'vite.cmd');
const projDir = __dirname;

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
