import { useState } from 'react';
import { auth } from '../../firebase';
import { db } from '../../firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight } from 'lucide-react';

const Login = ({ onRegisterClick, onSuccess, hideRegister }) => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    let loginIdentifier = formData.email;
    if (loginIdentifier && !loginIdentifier.includes('@')) {
      loginIdentifier = `${loginIdentifier}@hospital.com`;
    }

    try {
      const result = await signInWithEmailAndPassword(auth, loginIdentifier, formData.password);
      const user = result.user;

      // Fetch role from DB and reject patient accounts on the staff portal
      const snapshot = await get(ref(db, `users/${user.uid}`));
      const role = snapshot.exists() ? snapshot.val().role : null;

      if (!role || role === 'patient') {
        await signOut(auth);
        setError('Invalid credentials. Patients must use the Patient portal.');
        return;
      }

      onSuccess && onSuccess();
    } catch (err) {
      setError('Invalid credentials. Please check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md p-8 glass-card"
    >
      <h2 className="text-3xl font-bold text-white mb-6 text-center">Welcome <span className="text-gradient">Back</span></h2>
      
      {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-lg">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Email or Username"
            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:border-primary-500 outline-none transition-all"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            required
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="password"
            placeholder="Password"
            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:border-primary-500 outline-none transition-all"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary flex items-center justify-center gap-2 py-4 mt-4"
        >
          {loading ? 'Logging in...' : 'Sign In'}
          {!loading && <ArrowRight size={18} />}
        </button>
      </form>

      {!hideRegister && (
        <p className="text-slate-400 text-center mt-6 text-sm">
          Don't have an account?{' '}
          <button onClick={onRegisterClick} className="text-primary-400 font-semibold hover:underline">
            Register now
          </button>
        </p>
      )}
    </motion.div>
  );
};

export default Login;
