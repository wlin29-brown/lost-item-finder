import { AuthStatus } from "./components/AuthStatus";
import { BrowsePage } from "./pages/BrowsePage";

export default function App() {
  return (
    <div>
      <header>
        <AuthStatus />
      </header>
      <BrowsePage />
    </div>
  );
}
