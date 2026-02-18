
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, User, Loan, Installment, AppSettings, PaymentMethod } from './types';
import { getTodayISO, isMissed, generateInstallments } from './utils/loanLogic';
import Auth from './views/Auth';
import Home from './views/Home';
import Menu from './views/Menu';
import AddLoan from './views/AddLoan';
import AllRecords from './views/AllRecords';
import UpdatePayments from './views/UpdatePayments';
import Settings from './views/Settings';

const INACTIVITY_TIMEOUT = 90 * 1000; // 90 seconds

const App: React.FC = () => {
  const [view, setView] = useState<View>('SPLASH');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ reminderTime: '23:00' });
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  // Initialize data from localStorage
  useEffect(() => {
    const storedLoans = localStorage.getItem('loan_tracer_loans');
    const storedInstallments = localStorage.getItem('loan_tracer_installments');
    const storedSettings = localStorage.getItem('loan_tracer_settings');
    
    if (storedLoans) setLoans(JSON.parse(storedLoans));
    if (storedInstallments) setInstallments(JSON.parse(storedInstallments));
    if (storedSettings) setSettings(JSON.parse(storedSettings));

    // Show splash for 1.5s
    setTimeout(() => {
      setView('AUTH');
    }, 1500);
  }, []);

  // Persistence
  useEffect(() => {
    localStorage.setItem('loan_tracer_loans', JSON.stringify(loans));
    localStorage.setItem('loan_tracer_installments', JSON.stringify(installments));
    localStorage.setItem('loan_tracer_settings', JSON.stringify(settings));
  }, [loans, installments, settings]);

  // Inactivity Logic
  const resetTimer = useCallback(() => {
    setLastActivity(Date.now());
  }, []);

  useEffect(() => {
    if (currentUser && view !== 'AUTH' && view !== 'SPLASH') {
      const checkInactivity = () => {
        if (Date.now() - lastActivity > INACTIVITY_TIMEOUT) {
          setView('AUTH');
        }
      };
      const interval = setInterval(checkInactivity, 1000);
      return () => clearInterval(interval);
    }
  }, [currentUser, lastActivity, view]);

  useEffect(() => {
    const handleEvents = () => resetTimer();
    window.addEventListener('touchstart', handleEvents);
    window.addEventListener('mousedown', handleEvents);
    return () => {
      window.removeEventListener('touchstart', handleEvents);
      window.removeEventListener('mousedown', handleEvents);
    };
  }, [resetTimer]);

  const handleAddLoan = (newLoan: Loan) => {
    const generated = generateInstallments(newLoan);
    setLoans([...loans, newLoan]);
    setInstallments([...installments, ...generated]);
    setView('HOME');
  };

  const handleUpdatePayment = (instId: string, isPaid: boolean) => {
    setInstallments(prev => prev.map(inst => 
      inst.id === instId ? { ...inst, isPaid, paidDate: isPaid ? new Date().toISOString() : undefined } : inst
    ));
  };

  const handleBulkUpdatePayments = (instIds: string[], isPaid: boolean) => {
    const paidDate = isPaid ? new Date().toISOString() : undefined;
    setInstallments(prev => prev.map(inst => 
      instIds.includes(inst.id) ? { ...inst, isPaid, paidDate } : inst
    ));
  };

  const handleSettleLoan = (loanId: string) => {
    setLoans(prev => prev.map(l => l.id === loanId ? { ...l, status: 'completed' } : l));
  };

  const handleDeleteLoan = (loanId: string) => {
    setLoans(prev => prev.filter(l => l.id !== loanId));
    setInstallments(prev => prev.filter(inst => inst.loanId !== loanId));
  };

  if (view === 'SPLASH') {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
        <div className="text-4xl font-bold mb-4 tracking-tighter">LOAN TRACER</div>
        <div className="w-12 h-1 bg-white/30 rounded-full overflow-hidden">
          <div className="h-full bg-white animate-[loading_1.5s_ease-in-out_infinite]" style={{ width: '50%' }}></div>
        </div>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden max-w-md mx-auto shadow-2xl bg-white relative">
      {view === 'AUTH' && (
        <Auth 
          onSuccess={(user) => {
            setCurrentUser(user);
            setView('HOME');
          }} 
        />
      )}

      {view !== 'AUTH' && (
        <>
          <div className="flex-1 overflow-y-auto pb-20 pt-16 px-4">
            {view === 'HOME' && (
              <Home 
                loans={loans} 
                installments={installments} 
                onOpenMenu={() => setView('MENU')} 
              />
            )}
            {view === 'MENU' && (
              <Menu 
                onClose={() => setView('HOME')} 
                onNavigate={(v) => setView(v)} 
                onLogout={() => { setView('AUTH'); setCurrentUser(null); }}
              />
            )}
            {view === 'ADD_LOAN' && (
              <AddLoan 
                onSave={handleAddLoan} 
                onBack={() => setView('MENU')} 
              />
            )}
            {view === 'ALL_RECORDS' && (
              <AllRecords 
                loans={loans} 
                installments={installments} 
                onDeleteLoan={handleDeleteLoan}
                onBack={() => setView('MENU')} 
              />
            )}
            {view === 'UPDATE_PAYMENTS' && (
              <UpdatePayments 
                loans={loans} 
                installments={installments} 
                onUpdate={handleUpdatePayment}
                onBulkUpdate={handleBulkUpdatePayments}
                onSettle={handleSettleLoan}
                onBack={() => setView('MENU')} 
              />
            )}
            {view === 'SETTINGS' && (
              <Settings 
                settings={settings} 
                onSave={(s) => { setSettings(s); setView('MENU'); }} 
                onBack={() => setView('MENU')} 
              />
            )}
          </div>
          
          {/* Bottom Nav Bar (Android Style) */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-white border-t flex items-center justify-around z-20 shadow-lg px-2">
            <NavIcon active={view === 'HOME'} icon="🏠" label="Home" onClick={() => setView('HOME')} />
            <div className="relative -top-6">
                <button 
                  onClick={() => setView('ADD_LOAN')}
                  className="w-14 h-14 bg-indigo-600 rounded-full shadow-lg flex items-center justify-center text-white text-3xl active:scale-90 transition-transform"
                >
                  +
                </button>
            </div>
            <NavIcon active={view === 'MENU'} icon="☰" label="Menu" onClick={() => setView('MENU')} />
          </div>
        </>
      )}
    </div>
  );
};

const NavIcon: React.FC<{ active: boolean; icon: string; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-16 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}
  >
    <span className="text-xl">{icon}</span>
    <span className="text-[10px] font-medium uppercase mt-1">{label}</span>
  </button>
);

export default App;
