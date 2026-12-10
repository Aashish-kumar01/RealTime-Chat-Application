import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import {
  MessageSquare,
  Lock,
  Mail,
  User,
  AtSign,
  Sun,
  Moon,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email || formData.username, formData.password);
        addToast('Welcome back!', 'success');
      } else {
        if (formData.password !== formData.confirmPassword) {
          addToast('Passwords do not match', 'error');
          setLoading(false);
          return;
        }
        await register(formData);
        addToast('Account created successfully!', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || err.message || 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Demo user fast autofill for testing
  const fillDemo = (userType) => {
    if (userType === 'alice') {
      setFormData({
        name: 'Alice Johnson',
        username: 'alice',
        email: 'alice@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      });
    } else {
      setFormData({
        name: 'Bob Smith',
        username: 'bob',
        email: 'bob@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      });
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 dark:bg-navy-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      {/* Left Banner Section (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-950 p-12 flex-col justify-between relative overflow-hidden text-white">
        {/* Decorative background shapes */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-primary-400/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 z-10">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-inner">
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <div>
            <span className="text-2xl font-bold tracking-tight">ChatStream</span>
            <span className="ml-2 text-xs uppercase px-2 py-0.5 rounded-full bg-white/20 font-semibold tracking-wider">
              Real-Time
            </span>
          </div>
        </div>

        <div className="my-auto z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-medium mb-6">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Powered by WebSockets & Socket.IO</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight leading-tight mb-4">
            Instant, secure messaging built for the modern web.
          </h1>
          <p className="text-primary-100 text-base leading-relaxed mb-8">
            Experience ultra-low latency two-way messaging, group discussions, typing presence, media attachments, and persistent history.
          </p>

          <div className="grid grid-cols-2 gap-4 text-sm text-primary-50">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Real-Time WebSocket Sync</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Active Online Presence</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Live Typing Indicators</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Group Chat & Media Sharing</span>
            </div>
          </div>
        </div>

        <div className="z-10 flex items-center justify-between text-xs text-primary-200/80 border-t border-white/10 pt-6">
          <span>Enterprise MERN Architecture</span>
          <div className="flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>JWT + bcrypt Secured</span>
          </div>
        </div>
      </div>

      {/* Right Form Section */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-12 overflow-y-auto">
        {/* Header navigation bar */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="p-2 bg-primary-600 rounded-xl text-white">
              <MessageSquare className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold">ChatStream</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
              title="Toggle Dark/Light Mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </div>

        {/* Center Auth Card */}
        <div className="max-w-md w-full mx-auto my-auto">
          {/* Tabs */}
          <div className="flex p-1 bg-slate-200/70 dark:bg-navy-900 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                isLogin
                  ? 'bg-white dark:bg-navy-800 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                !isLogin
                  ? 'bg-white dark:bg-navy-800 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">
              {isLogin ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isLogin
                ? 'Sign in to access your conversations and contacts.'
                : 'Enter your credentials to join real-time conversations.'}
            </p>
          </div>

          {/* Quick autofill helper pills */}
          <div className="mb-6 p-3 bg-primary-50/70 dark:bg-navy-900/60 border border-primary-100 dark:border-navy-800 rounded-xl">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-primary-700 dark:text-primary-300">Quick Demo Testing:</span>
              <span className="text-slate-500 dark:text-slate-400">Click to autofill</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fillDemo('alice')}
                className="flex-1 py-1.5 px-3 rounded-lg text-xs font-medium bg-white dark:bg-navy-800 border border-primary-200 dark:border-navy-700 hover:border-primary-400 dark:hover:border-primary-500 text-primary-700 dark:text-primary-300 transition"
              >
                Alice (User A)
              </button>
              <button
                type="button"
                onClick={() => fillDemo('bob')}
                className="flex-1 py-1.5 px-3 rounded-lg text-xs font-medium bg-white dark:bg-navy-800 border border-primary-200 dark:border-navy-700 hover:border-primary-400 dark:hover:border-primary-500 text-primary-700 dark:text-primary-300 transition"
              >
                Bob (User B)
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-5 h-5 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Jane Doe"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <AtSign className="w-5 h-5 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      name="username"
                      required
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="janedoe"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isLogin ? 'Email or Username' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                <input
                  type={isLogin ? 'text' : 'email'}
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={isLogin ? 'alice@example.com or alice' : 'jane@example.com'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                  <input
                    type="password"
                    name="confirmPassword"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-medium text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.99] transition shadow-md shadow-primary-500/20 flex items-center justify-center gap-2 disabled:opacity-70 mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? 'Sign In to ChatStream' : 'Complete Registration'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-400 dark:text-slate-500 pt-8">
          ChatStream Real-Time WebSockets • MERN Stack Architecture
        </div>
      </div>
    </div>
  );
};

