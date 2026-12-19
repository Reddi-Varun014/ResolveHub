import { Toaster } from 'react-hot-toast';
import { AppRoutes } from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <>
      <AppRoutes />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            border: '1px solid #e4e9f2',
            borderRadius: '12px',
            color: '#17243a',
            fontSize: '14px',
          },
        }}
      />
    </>
  );
}
