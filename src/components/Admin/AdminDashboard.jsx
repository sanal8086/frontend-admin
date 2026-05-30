import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, UserPlus, Calendar, ChevronLeft, LayoutDashboard, LogOut, Clock } from 'lucide-react';
import { db } from '../../firebase';
import { ref, onValue } from 'firebase/database';
import AdminDoctors from './AdminDoctors';
import AdminUsers from './AdminUsers';
import AdminAvailability from './AdminAvailability';
import API_BASE_URL from '../../config';

const AdminDashboard = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [counts, setCounts] = useState({ doctors: 0, users: 0, bookings: 0 });

  useEffect(() => {
    // Fetch Doctors Count
    const doctorsRef = ref(db, 'doctors');
    onValue(doctorsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const count = Array.isArray(data) ? data.filter(d => d !== null).length : Object.keys(data).length;
        setCounts(prev => ({ ...prev, doctors: count }));
      }
    });

    // Fetch Users Count
    const usersRef = ref(db, 'users');
    onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        setCounts(prev => ({ ...prev, users: Object.keys(snapshot.val()).length }));
      }
    });

    // Fetch Bookings Count (Today)
    const bookingsRef = ref(db, 'bookings');
    const today = new Date().toISOString().split('T')[0];
    onValue(bookingsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const todayBookings = Object.values(data).filter(b => b.date === today).length;
        setCounts(prev => ({ ...prev, bookings: todayBookings }));
      }
    });


  }, []);

  const stats = [
    { label: 'Total Doctors', value: counts.doctors, icon: UserPlus, color: 'text-primary-400' },
    { label: 'Total Users', value: counts.users, icon: Users, color: 'text-blue-400' },
    { label: 'Today\'s Bookings', value: counts.bookings, icon: Calendar, color: 'text-green-400' },
  ];

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'doctors', label: 'Manage Doctors', icon: UserPlus },
    { id: 'users', label: 'Manage Users', icon: Users },
    { id: 'availability', label: 'Availability', icon: Calendar },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'doctors': return <AdminDoctors />;
      case 'users': return <AdminUsers />;
      case 'availability': return <AdminAvailability />;
      default: return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {stats.map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-6 flex items-center gap-4"
            >
              <div className={`w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <div>
                <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 pt-28 pb-12 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar */}
          <aside className="w-full md:w-64 shrink-0">

            <div className="glass-card p-2 space-y-1">
              {menuItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    activeTab === item.id 
                      ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20' 
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-grow">
            <header className="mb-10">
              <h1 className="text-4xl font-bold text-white mb-2 capitalize">
                {activeTab === 'overview' ? 'Admin ' : ''}
                <span className="text-gradient">{activeTab}</span>
              </h1>
              <p className="text-slate-400">Manage your hospital operations and data.</p>
            </header>

            {renderContent()}
          </main>

        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
