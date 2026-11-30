import { SignUp } from "@clerk/clerk-react";
import { motion } from "framer-motion";

export default function Signup() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '2rem' }}>
      <SignUp signInUrl="/login" forceRedirectUrl="/" />
    </motion.div>
  );
}
