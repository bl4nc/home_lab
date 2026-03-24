import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';

var DEFAULT_ALLOWED_HOSTS = [
    'localhost',
    '127.0.0.1',
];
function parseAllowedHosts(rawHosts) {
    if (!rawHosts) {
        return DEFAULT_ALLOWED_HOSTS;
    }
    var hosts = rawHosts
        .split(',')
        .map(function (host) { return host.trim(); })
        .filter(Boolean);
    return hosts.length > 0 ? hosts : DEFAULT_ALLOWED_HOSTS;
}
export default defineConfig(function (_a) {
    var _b;
    var mode = _a.mode;
    var env = loadEnv(mode, process.cwd(), '');
    var allowedHosts = parseAllowedHosts((_b = process.env.VITE_ALLOWED_HOSTS) !== null && _b !== void 0 ? _b : env.VITE_ALLOWED_HOSTS);
    return {
        base: './',
        plugins: [react()],
        server: {
            host: '0.0.0.0',
            port: 5173,
            allowedHosts: allowedHosts,
        },
        preview: {
            host: '0.0.0.0',
            port: 4173,
            allowedHosts: allowedHosts,
        },
    };
});
