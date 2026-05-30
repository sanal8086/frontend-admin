import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { auth } from '../firebase'
import { signOut } from 'firebase/auth'
import { User, LogOut, ChevronDown, Calendar, Settings } from 'lucide-react'

const navLinks = ['Home', 'Specializations', 'Doctors', 'Contact']

const Header = ({ hospitalInfo, setView, currentView, onLoginClick }) => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  
  const { currentUser, userData } = useAuth()
  const showNav = !userData || (userData.role !== 'admin' && userData.role !== 'doctor')

  useEffect(() => {
    setUserDropdownOpen(false)
  }, [currentUser])

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 60)
      const sections = navLinks.map(n => n.toLowerCase())
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i])
        if (el && window.scrollY >= el.offsetTop - 120) {
          setActiveSection(sections[i])
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogout = async () => {
    try {
      await signOut(auth)
    } catch (error) {
      console.error("Logout failed:", error)
    }
  }

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        isScrolled
          ? 'bg-slate-950/85 backdrop-blur-xl border-b border-white/8 shadow-[0_4px_24px_rgba(0,0,0,0.4)]'
          : 'bg-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-6 lg:pl-12 py-3 flex items-center justify-between">

        {/* Logo */}
        <motion.a
          href="#home"
          onClick={(e) => { e.preventDefault(); setView('home'); setUserDropdownOpen(false); }}
          className="flex items-center"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          <img
            src="/logo.png"
            alt="Hyaat Hospital"
            className="h-14 w-auto object-contain drop-shadow-lg"
          />
        </motion.a>

        {/* Desktop nav */}
        <ul className="hidden md:flex items-center gap-8 ml-auto">
          {showNav && navLinks.map((item, i) => {
            const isActive = activeSection === item.toLowerCase()
            return (
              <motion.li
                key={item}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.07 }}
              >
                <a
                  href={`#${item.toLowerCase()}`}
                  onClick={() => { setView('home'); setUserDropdownOpen(false); }}
                  className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    isActive
                      ? 'text-primary-300 bg-primary-500/12'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  {item}
                  {isActive && (
                    <motion.span
                      layoutId="nav-indicator"
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary-400"
                    />
                  )}
                </a>
              </motion.li>
            )
          })}
        </ul>

        {/* CTA + Auth */}
        <div className="flex items-center gap-8 ml-8">
          {currentUser ? (
            <div className="relative">
              <button 
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 bg-white/8 hover:bg-white/14 px-4 py-2.5 rounded-xl transition-all border border-white/5"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-xs">
                  {userData?.name?.charAt(0) || currentUser.email?.charAt(0).toUpperCase()}
                </div>
                <span className="text-white text-sm font-semibold hidden sm:block max-w-[100px] truncate">
                  {userData?.name?.split(' ')[0] || 'User'}
                </span>
                <ChevronDown size={14} className={`text-slate-400 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {userDropdownOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-3 w-56 bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-2 shadow-2xl overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-white/5 mb-1">
                      <p className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-1">Signed in as</p>
                      <p className="text-sm text-white font-medium truncate">{currentUser.email}</p>
                    </div>
                    {userData?.role === 'admin' && (
                      <button 
                        onClick={() => { setView('admin'); setUserDropdownOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-primary-300 hover:bg-primary-500/10 rounded-xl transition-all"
                      >
                        <Settings size={16} className="text-primary-400" />
                        Admin Panel
                      </button>
                    )}
                    {userData?.role === 'doctor' && (
                      <button 
                        onClick={() => { setView('doctor'); setUserDropdownOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-primary-300 hover:bg-primary-500/10 rounded-xl transition-all"
                      >
                        <User size={16} className="text-primary-400" />
                        Doctor Dashboard
                      </button>
                    )}

                    {userData?.role !== 'admin' && userData?.role !== 'doctor' && (
                      <button 
                        onClick={() => { setView('bookings'); setUserDropdownOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:bg-white/5 rounded-xl transition-all"
                      >
                        <Calendar size={16} className="text-primary-400" />
                        My Bookings
                      </button>
                    )}
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-8">
              <button
                onClick={onLoginClick}
                className="btn-primary py-2.5 px-6 text-sm"
              >
                Sign In
              </button>
            </div>
          )}

          {/* Hamburger */}
          <button
            onClick={() => setMobileOpen(o => !o)}
            className="md:hidden w-9 h-9 flex flex-col justify-center items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 transition-colors"
            aria-label="Toggle menu"
          >
            <motion.span
              animate={{ rotate: mobileOpen ? 45 : 0, y: mobileOpen ? 6 : 0 }}
              className="block w-5 h-0.5 bg-white rounded-full origin-center"
            />
            <motion.span
              animate={{ opacity: mobileOpen ? 0 : 1 }}
              className="block w-5 h-0.5 bg-white rounded-full"
            />
            <motion.span
              animate={{ rotate: mobileOpen ? -45 : 0, y: mobileOpen ? -6 : 0 }}
              className="block w-5 h-0.5 bg-white rounded-full origin-center"
            />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="md:hidden overflow-hidden bg-slate-950/95 backdrop-blur-xl border-t border-white/8"
          >
            <div className="px-6 py-4 space-y-1">
              {showNav && navLinks.map(item => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-white hover:bg-white/10 font-medium transition-all"
                >
                  {item}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}

export default Header
