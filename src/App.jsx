import { useState, useEffect } from 'react'
import API_BASE_URL from './config'
import AdminDashboard from './components/Admin/AdminDashboard'
import DoctorDashboard from './components/Doctor/DoctorDashboard'
import Header from './components/Header'
import Hero from './components/Hero'
import Specializations from './components/Specializations'
import Doctors from './components/Doctors'
import Contact from './components/Contact'
import Footer from './components/Footer'
import Login from './components/Auth/Login'
import { useAuth } from './context/AuthContext'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { auth } from './firebase'
import { signOut } from 'firebase/auth'

function App() {
  const [hospitalInfo, setHospitalInfo] = useState(null)
  const [selectedSpecialization, setSelectedSpecialization] = useState('General Medicine')
  const [view, setView] = useState('home')

  const { currentUser, userData } = useAuth()

  // Login Modal state
  const [showLoginModal, setShowLoginModal] = useState(false)

  const handleLogout = async () => {
    await signOut(auth)
  }

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/hospital-info`)
      .then(res => res.json())
      .then(data => setHospitalInfo(data))
      .catch(err => console.error('Error fetching hospital info:', err))
  }, [])

  // ─── Unauthenticated: show landing page + login modal ───────────────────────
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Header
          hospitalInfo={hospitalInfo}
          setView={setView}
          currentView={view}
          onLoginClick={() => setShowLoginModal(true)}
        />

        <Hero hospitalInfo={hospitalInfo} />
        <Specializations setSelectedSpecialization={setSelectedSpecialization} />
        <Doctors
          selectedSpecialization={selectedSpecialization}
          setSelectedSpecialization={setSelectedSpecialization}
        />
        <Contact hospitalInfo={hospitalInfo} />
        <Footer hospitalInfo={hospitalInfo} />

        {/* Login Modal */}
        <AnimatePresence>
          {showLoginModal && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
                onClick={() => setShowLoginModal(false)}
              />
              <div className="relative z-10 w-full max-w-md">
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="absolute -top-12 right-0 text-white/50 hover:text-white transition-colors"
                >
                  <X size={32} />
                </button>
                <Login
                  onSuccess={() => setShowLoginModal(false)}
                  hideRegister={true}
                />
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // ─── Authenticated: show role-based dashboard ────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950">
      <Header
        hospitalInfo={hospitalInfo}
        setView={setView}
        currentView={view}
        onLoginClick={() => setShowLoginModal(true)}
      />

      {userData?.role === 'admin' ? (
        <AdminDashboard />
      ) : userData?.role === 'doctor' ? (
        <DoctorDashboard user={currentUser} userData={userData} />
      ) : (
        <div className="pt-32 text-center text-white">
          <h2 className="text-2xl font-bold">Unauthorized</h2>
          <p className="text-slate-400 mt-2">You do not have staff permissions to view this portal.</p>
          <button onClick={handleLogout} className="btn-primary mt-6 px-8 py-2">Logout</button>
        </div>
      )}
    </div>
  )
}

export default App
