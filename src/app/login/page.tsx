import { googleSignInEnabled } from "@/lib/googleAuth";
import { LoginView } from "./LoginView";

export default function LoginPage() {
  return <LoginView google={googleSignInEnabled()} />;
}
