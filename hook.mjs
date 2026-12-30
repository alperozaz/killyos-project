import { registerHooks } from 'node:module';
const GAME = process.env.GAME || '/home/user/killyos-project';
registerHooks({ resolve(s, c, n) { return s === 'three' ? { url: 'file://' + GAME + '/vendor/three.module.min.js', shortCircuit: true } : n(s, c); } });
