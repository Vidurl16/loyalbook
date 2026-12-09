import { googleSignInEnabled } from "@/lib/googleAuth";
import { SignUpView } from "./SignUpView";

export default function SignUpPage() {
  return <SignUpView google={googleSignInEnabled()} />;
}
