import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { toast.error('Enter your email address'); return; }
    setLoading(true);
    try {
      // Backend stub — in production this triggers an email
      await api.post('/auth/forgot-password/', { email }).catch(() => {});
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 p-4">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl shadow-xl border border-gray-800 p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-emerald-900/50 rounded-xl flex items-center justify-center mb-4 border border-emerald-800">
            <Package className="w-6 h-6 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">Reset Password</h2>
          <p className="text-gray-400 text-sm mt-2 text-center">
            Enter your account email and we'll send a reset link
          </p>
        </div>

        {sent ? (
          <div className="text-center">
            <div className="w-16 h-16 bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-700">
              <CheckCircle className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-white font-semibold text-lg mb-2">Check your inbox</h3>
            <p className="text-gray-400 text-sm mb-6">
              If an account exists for <span className="text-emerald-400 font-medium">{email}</span>,
              a reset link has been sent.
            </p>
            <p className="text-xs text-gray-600 mb-6">
              Didn't receive it? Check your spam folder or contact your admin.
            </p>
            <Link to="/login" className="flex items-center justify-center gap-2 text-emerald-400 hover:text-emerald-300 text-sm font-medium transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                <Mail className="w-4 h-4 inline mr-1" /> Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                placeholder="name@company.com"
                required
              />
            </div>
            <Button
              type="submit"
              isLoading={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-lg font-medium transition-colors"
            >
              Send Reset Link
            </Button>
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 text-gray-400 hover:text-gray-300 text-sm transition-colors mt-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back to login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
