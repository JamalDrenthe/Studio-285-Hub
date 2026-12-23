import {createRoot} from 'react-dom/client';
import ConnectedHub from './connected/ConnectedHub';
import './index.css';

// Production mounts only the authenticated, connected hub. The original design
// prototype is retained in App.tsx for development reference, not user traffic.
createRoot(document.getElementById('root')!).render(<ConnectedHub />);
