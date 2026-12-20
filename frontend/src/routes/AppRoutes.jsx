import {
  createBrowserRouter,
  RouterProvider,
} from 'react-router-dom';
import { appRoutes } from './appRouteConfig.jsx';

const browserRouter = createBrowserRouter(appRoutes);

export function AppRoutes() {
  return <RouterProvider router={browserRouter} />;
}
