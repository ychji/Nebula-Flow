import { SignIn } from "@clerk/clerk-react";
import { motion } from "framer-motion";

export default function Login() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '2rem' }}>
      <SignIn signUpUrl="/signup" forceRedirectUrl="/" />
    </motion.div>
  );
}
