
import React, { useState, useEffect } from 'react';
import { signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from './firebaseConfig';
import { Alarm, UserProfile } from './types';
import { 
  createOrUpdateUser, 
  subscribeToGroupAlarms, 
  addAlarmToGroup, 
  joinGroup,
  toggleAlarm,
  deleteAlarm
} from './services/alarmService';
import { requestNotificationPermission, onForegroundMessage } from './services/notificationService';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [newGroupInput, setNewGroupInput] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAlarm, setNewAlarm] = useState({ time: '', date: '', label: '' });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const p = await createOrUpdateUser(u);
        setProfile(p);
        requestNotificationPermission(u.uid);
        onForegroundMessage();
      } else {
        setProfile(null);
        setAlarms([]);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (profile?.groupId) {
      const unsubAlarms = subscribeToGroupAlarms(profile.groupId, (updatedAlarms) => {
        setAlarms(updatedAlarms);
      });
      return () => unsubAlarms();
    }
  }, [profile?.groupId]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login Error:", err);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleJoinGroup = async () => {
    if (!user || !newGroupInput.trim()) return;
    await joinGroup(user.uid, newGroupInput.trim());
    setProfile(prev => prev ? { ...prev, groupId: newGroupInput.trim() } : null);
    setNewGroupInput('');
  };

  const handleAddAlarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.groupId || !user) return;
    
    await addAlarmToGroup(profile.groupId, {
      time: newAlarm.time,
      date: newAlarm.date,
      label: newAlarm.label || 'Nueva Alarma',
      active: true,
      createdBy: user.uid,
      createdAt: Date.now()
    });

    setNewAlarm({ time: '', date: '', label: '' });
    setShowAddModal(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 p-4">
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center">
          <h1 className="text-3xl font-extrabold text-gray-800 mb-2">MyDays Test</h1>
          <p className="text-gray-500 mb-8">Alarmas familiares compartidas</p>
          <button 
            onClick={handleLogin}
            className="w-full bg-white border-2 border-gray-100 py-3 px-6 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-50 transition-all shadow-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="G" />
            <span className="font-semibold text-gray-700">Entrar con Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b sticky top-0 z-10 px-4 py-4 sm:px-8 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <img src={user.photoURL || 'https://picsum.photos/40/40'} className="w-10 h-10 rounded-full border" alt="Profile" />
          <div>
            <h2 className="text-lg font-bold leading-none">{profile?.displayName || 'Cargando...'}</h2>
            <p className="text-xs text-gray-400 mt-1">Grupo: {profile?.groupId || 'Sin Grupo'}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="text-sm text-red-500 font-medium px-4 py-2 hover:bg-red-50 rounded-lg transition-colors">Salir</button>
      </header>

      <main className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
        {!profile?.groupId ? (
          <div className="bg-blue-600 rounded-3xl p-8 text-white shadow-lg">
            <h3 className="text-2xl font-bold mb-2">Únete a un grupo</h3>
            <p className="opacity-90 mb-6">Introduce el ID familiar para sincronizar tus alarmas con los demás.</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                type="text" 
                placeholder="Ej: FAMILIA-PASCUAL" 
                value={newGroupInput}
                onChange={(e) => setNewGroupInput(e.target.value)}
                className="flex-1 px-5 py-3 rounded-2xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
              <button 
                onClick={handleJoinGroup}
                className="bg-white text-blue-600 px-8 py-3 rounded-2xl font-bold hover:bg-blue-50 transition-colors shadow-sm"
              >
                Unirse
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-gray-800">Alarmas del Grupo</h3>
              <span className="px-3 py-1 bg-gray-200 rounded-full text-xs font-bold text-gray-600 uppercase tracking-wider">{profile.groupId}</span>
            </div>

            <div className="grid gap-4">
              {alarms.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <p className="italic">No hay alarmas programadas.</p>
                </div>
              )}
              {alarms.map(alarm => (
                <div key={alarm.id} className={`p-6 rounded-3xl flex items-center justify-between transition-all ${alarm.active ? 'bg-white shadow-md' : 'bg-gray-100 opacity-60'}`}>
                  <div>
                    <div className="text-3xl font-black text-gray-800 leading-none mb-1">{alarm.time}</div>
                    <div className="text-xs font-semibold text-blue-600 uppercase mb-2 tracking-wide">{alarm.date}</div>
                    <div className="text-sm font-medium text-gray-500">{alarm.label}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => toggleAlarm(profile.groupId!, alarm.id, !alarm.active)}
                      className={`w-14 h-8 rounded-full p-1 transition-colors ${alarm.active ? 'bg-blue-600' : 'bg-gray-300'}`}
                    >
                      <div className={`w-6 h-6 bg-white rounded-full transition-transform transform ${alarm.active ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                    <button 
                      onClick={() => deleteAlarm(profile.groupId!, alarm.id)}
                      className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Persistent Call-to-Action */}
      {profile?.groupId && (
        <div className="fixed bottom-0 left-0 right-0 p-6 pointer-events-none">
          <div className="max-w-2xl mx-auto flex justify-end pointer-events-auto">
            <button 
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 text-white w-16 h-16 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
            </button>
          </div>
        </div>
      )}

      {/* Modal for adding alarm */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-gray-800">Nueva Alarma</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleAddAlarm} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Hora</label>
                <input 
                  type="time" 
                  required
                  value={newAlarm.time}
                  onChange={(e) => setNewAlarm(p => ({ ...p, time: e.target.value }))}
                  className="w-full text-4xl font-bold p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Fecha</label>
                <input 
                  type="date" 
                  required
                  value={newAlarm.date}
                  onChange={(e) => setNewAlarm(p => ({ ...p, date: e.target.value }))}
                  className="w-full text-lg font-bold p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Etiqueta (Opcional)</label>
                <input 
                  type="text" 
                  placeholder="Ej: Levantar al niño"
                  value={newAlarm.label}
                  onChange={(e) => setNewAlarm(p => ({ ...p, label: e.target.value }))}
                  className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-blue-600 text-white py-5 rounded-3xl font-black text-xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all"
              >
                Programar Alarma
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
