import { MasterRouter } from './src/services/router/MasterRouter.js';

console.log('Testing Master AI Router:');
console.log('1. "hello" ->', MasterRouter.routeMessage('hello'));
console.log('2. "write a react component for a dashboard" ->', MasterRouter.routeMessage('write a react component for a dashboard'));
console.log('3. "read my workspace files" ->', MasterRouter.routeMessage('read my workspace files'));
