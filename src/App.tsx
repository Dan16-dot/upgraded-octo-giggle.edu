/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  AlertTriangle, 
  Users, 
  BookOpen, 
  Clock, 
  MessageSquare, 
  TrendingUp, 
  TrendingDown, 
  ChevronRight,
  Search,
  Filter,
  BrainCircuit,
  ArrowUpRight,
  LogOut,
  LayoutDashboard,
  Calendar,
  Settings,
  Mail,
  Zap,
  Loader2,
  X,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  ClipboardList,
  FileText,
  Calculator,
  PieChart as PieChartIcon
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { utils, writeFile, read } from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Student, RiskLevel } from './types';
import { getAIPrediction } from './geminiService';
import { auth } from './firebase';
import { firebaseService } from './firebaseService';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  updateProfile
} from 'firebase/auth';

import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths 
} from 'date-fns';
import { es } from 'date-fns/locale';

// --- Components ---

interface Assignment {
  id: string;
  title: string;
  type: 'Parcial' | 'Taller' | 'Exposición' | 'Mapa Conceptual' | 'Mapa Mental' | 'Trabajo Escrito' | 'Examen';
  date: Date;
}

const CalendarComponent = ({ assignments, onAddAssignment, onRemoveAssignment }: { 
  assignments: Assignment[], 
  onAddAssignment: (assignment: Assignment) => void,
  onRemoveAssignment: (id: string) => void
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isAdding, setIsAdding] = useState<{ day: Date } | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<Assignment['type']>('Parcial');
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const handleDayClick = (day: Date) => {
    // Only allow weekdays
    const dayOfWeek = day.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      alert('Las actividades solo se pueden programar de lunes a viernes.');
      return;
    }
    setIsAdding({ day });
  };

  return (
    <div className="bg-board-card border border-board-line rounded-3xl shadow-xl overflow-hidden max-w-4xl mx-auto">
      {isAdding && (
        <div className="fixed inset-0 bg-board-ink/60 backdrop-blur-sm z-[150] flex items-center justify-center p-6">
          <div className="bg-board-card p-8 rounded-3xl w-full max-w-sm shadow-2xl space-y-6">
            <h3 className="text-xl font-bold">Nueva Actividad ({format(isAdding.day, 'dd/MM')})</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold opacity-40">Título</label>
                <input 
                  autoFocus
                  className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                  placeholder="Ej: Examen Parcial I"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold opacity-40">Tipo</label>
                <select 
                  className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                  value={newType}
                  onChange={e => setNewType(e.target.value as any)}
                >
                  <option value="Parcial">Parcial</option>
                  <option value="Taller">Taller</option>
                  <option value="Exposición">Exposición</option>
                  <option value="Mapa Conceptual">Mapa Conceptual</option>
                  <option value="Mapa Mental">Mapa Mental</option>
                  <option value="Trabajo Escrito">Trabajo Escrito</option>
                  <option value="Examen">Examen</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setIsAdding(null)}
                  className="flex-1 py-3 bg-board-bg rounded-xl font-bold text-sm"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    if (!newTitle) return;
                    onAddAssignment({
                      id: Date.now().toString(),
                      title: newTitle,
                      type: newType,
                      date: isAdding.day
                    });
                    setIsAdding(null);
                    setNewTitle('');
                  }}
                  className="flex-1 py-3 bg-accent-bg text-accent-text rounded-xl font-bold text-sm"
                >
                  Agregar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="p-8 border-b border-board-line flex items-center justify-between bg-board-bg/20">
        <div>
          <h2 className="text-3xl font-bold tracking-tighter capitalize">
            {format(currentDate, 'MMMM yyyy', { locale: es })}
          </h2>
          <p className="text-xs font-medium opacity-40 uppercase tracking-widest mt-1">Calendario de Actividades Académicas</p>
        </div>
        <div className="flex gap-2">
          <button onClick={prevMonth} className="p-3 hover:bg-accent-bg hover:text-accent-text rounded-xl border border-board-line transition-all">
            <TrendingDown className="rotate-90" size={20} />
          </button>
          <button onClick={nextMonth} className="p-3 hover:bg-accent-bg hover:text-accent-text rounded-xl border border-board-line transition-all">
            <TrendingUp className="-rotate-90" size={20} />
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 border-b border-board-line">
        {['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'].map(day => (
          <div key={day} className="py-4 text-center text-[10px] uppercase font-bold tracking-widest opacity-40">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          const dayAssignments = assignments.filter(a => isSameDay(a.date, day));
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;

          return (
            <div 
              key={i} 
              onClick={() => isSameMonth(day, monthStart) && handleDayClick(day)}
              className={`min-h-[120px] p-4 border-r border-b border-board-line last:border-r-0 transition-colors cursor-pointer group ${
                !isSameMonth(day, monthStart) ? 'opacity-20' : ''
              } ${isSameDay(day, new Date()) ? 'bg-board-ink/5' : ''} ${isWeekend ? 'bg-board-bg/10' : 'hover:bg-board-bg/30'}`}
            >
              <div className={`text-sm font-mono font-bold ${isSameDay(day, new Date()) ? 'text-emerald-500' : ''}`}>
                {format(day, 'd')}
              </div>
              
              <div className="mt-2 space-y-1">
                {dayAssignments.map(a => (
                  <div 
                    key={a.id} 
                    className={`text-[9px] p-1.5 pr-5 rounded-lg font-bold uppercase relative group/item border ${
                      a.type === 'Examen' ? 'bg-red-100 text-red-700 border-red-200' : 
                      a.type === 'Exposición' ? 'bg-blue-100 text-blue-700 border-blue-200' : 
                      a.type === 'Taller' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                      a.type === 'Parcial' ? 'bg-rose-100 text-rose-700 border-rose-200' :
                      'bg-amber-100 text-amber-700 border-amber-200'
                    }`}
                  >
                    <div className="opacity-60 text-[7px] leading-none mb-0.5">{a.type}</div>
                    <div className="truncate">{a.title}</div>
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onRemoveAssignment(a.id);
                      }}
                      className="absolute top-1/2 -translate-y-1/2 right-1 p-2 bg-white shadow-xl border border-slate-200 hover:bg-red-600 hover:text-white rounded-lg transition-all text-red-600 z-50 cursor-pointer pointer-events-auto"
                      title="Eliminar actividad"
                    >
                      <X size={14} strokeWidth={4} />
                    </button>
                  </div>
                ))}
                {isSameMonth(day, monthStart) && !isWeekend && dayAssignments.length === 0 && (
                  <div className="text-[9px] opacity-0 group-hover:opacity-30 font-bold uppercase text-center mt-2">+ Actividad</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const LoginPage = () => {
  const [isRegistering, setIsRegistering] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegistering) {
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCred.user, { displayName: name });
        await firebaseService.syncTeacherProfile();
        alert('Registro exitoso. Bienvenido a la plataforma.');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      if (error.code === 'auth/email-already-in-use') {
        alert('El correo ya está en uso. Intente iniciar sesión.');
        setIsRegistering(false);
      } else if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
        alert('Credenciales inválidas. Verifique su correo y contraseña.');
      } else {
        alert('Ocurrió un error: ' + (error.message || 'Desconocido'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-board-bg p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-board-card border border-board-line p-10 shadow-xl rounded-2xl"
      >
        <div className="text-center mb-10">
          <div className="inline-flex bg-accent-bg p-3 rounded-2xl mb-4 text-accent-text">
            <Zap size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tighter text-board-ink">EduCore</h1>
          <p className="font-serif italic text-sm opacity-50 mt-2">
            {isRegistering ? 'Cree su cuenta de docente para comenzar' : 'Inicie sesión con su cuenta registrada'}
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {isRegistering && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-1"
            >
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Nombre Completo</label>
              <input 
                type="text" 
                required
                className="w-full bg-board-bg/50 border border-board-line rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 ring-board-ink/10 transition-all font-medium"
                placeholder="Juan Pérez"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </motion.div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Email Institucional</label>
            <input 
              type="email" 
              required
              className="w-full bg-board-bg/50 border border-board-line rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 ring-board-ink/10 transition-all font-medium"
              placeholder="profesor@universidad.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Contraseña</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                required
                className="w-full bg-board-bg/50 border border-board-line rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 ring-board-ink/10 transition-all font-medium"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100 transition-opacity"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
              isRegistering 
                ? 'bg-board-ink text-white hover:bg-board-ink/90' 
                : 'bg-accent-bg text-accent-text hover:opacity-90'
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                {isRegistering ? 'Registrarse ahora' : 'Ingresar a la Consola'}
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-xs font-bold text-board-ink/60 hover:text-board-ink transition-colors"
          >
            {isRegistering ? '¿Ya tiene cuenta? Inicie sesión' : '¿No tiene cuenta? Regístrese primero'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const AddStudentModal = ({ onClose, onAdd }: { onClose: () => void, onAdd: (s: any) => void }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    age: 20,
    gender: 'Masculino' as any,
    averageGrade: 0,
    connectionTime: 0
  });

  return (
    <div className="fixed inset-0 bg-board-ink/60 backdrop-blur-sm z-[60] flex items-center justify-center p-6">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-board-card max-w-lg w-full rounded-2xl p-8 shadow-2xl space-y-6"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold tracking-tight">Agregar Nuevo Estudiante</h2>
          <button onClick={onClose} className="p-2 hover:bg-board-bg rounded-lg"><X size={20} /></button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-40">Nombre Completo</label>
            <input 
              className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-40">Email</label>
            <input 
              className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-40">Calificación Promedio</label>
              <input 
                type="number"
                className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                placeholder="0-100"
                onChange={e => setFormData({...formData, averageGrade: parseInt(e.target.value) || 0})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-40">Horas Semanales</label>
              <input 
                type="number"
                className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                placeholder="0-40"
                onChange={e => setFormData({...formData, connectionTime: parseInt(e.target.value) || 0})}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-40">Edad</label>
              <input 
                type="number"
                className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                value={formData.age}
                onChange={e => setFormData({...formData, age: parseInt(e.target.value)})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-40">Género</label>
              <select 
                className="w-full bg-board-bg/50 border border-board-line rounded-lg px-4 py-2 text-sm"
                value={formData.gender}
                onChange={e => setFormData({...formData, gender: e.target.value as any})}
              >
                <option value="Masculino">Masculino</option>
                <option value="Femenino">Femenino</option>
              </select>
            </div>
          </div>
        </div>

        <button 
          onClick={() => {
            onAdd({...formData, id: Date.now().toString(), avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.name}`, riskTrend: 'stable', lateAssignments: 0, lastLogin: 'Nunca' });
            onClose();
          }}
          disabled={!formData.name || !formData.email}
          className="w-full bg-accent-bg text-accent-text py-3 rounded-lg font-bold disabled:opacity-30 transition-opacity"
        >
          Registrar Estudiante
        </button>
      </motion.div>
    </div>
  );
};

const Badge = ({ level }: { level: RiskLevel }) => {
  const styles = {
    high: 'bg-red-100 text-red-700 border-red-200',
    medium: 'bg-amber-100 text-amber-700 border-amber-200',
    low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };

  const labels = {
    high: 'Alto Riesgo',
    medium: 'Riesgo Medio',
    low: 'Bajo Riesgo',
  };

  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold border ${styles[level]}`}>
      {labels[level]}
    </span>
  );
};

const getRiskLevel = (grade: number): RiskLevel => {
  if (grade < 60) return 'high';
  if (grade < 80) return 'medium';
  return 'low';
};

const StatCard = ({ title, value, subvalue, icon: Icon, color, trend }: any) => (
  <div className="bg-board-card p-6 border-b border-r border-board-line flex flex-col justify-between">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-bold ${trend > 0 ? 'text-emerald-500' : trend < 0 ? 'text-red-500' : 'text-board-ink/30'}`}>
          {trend > 0 ? <TrendingUp size={14} /> : trend < 0 ? <TrendingDown size={14} /> : null}
          {trend !== 0 && `${Math.abs(trend)}%`}
        </div>
      )}
    </div>
    <div>
      <p className="font-serif italic text-xs text-board-ink/50 uppercase tracking-wider mb-1">{title}</p>
      <div className="flex items-baseline gap-2">
        <p className="text-3xl font-mono tracking-tighter font-bold">{value}</p>
        {subvalue && <p className="text-sm font-bold opacity-30">{subvalue}</p>}
      </div>
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [teacherName, setTeacherName] = useState('Profesor');
  const [teacherProfile, setTeacherProfile] = useState<any>(null);
  const [sessionStartTime] = useState(new Date());
  
  const [currentPeriod, setCurrentPeriod] = useState('2026-1');
  const [currentView, setCurrentView] = useState('Dashboard');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light');
  const [students, setStudents] = useState<Student[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [currentObservations, setCurrentObservations] = useState<any[]>([]);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRisk, setFilterRisk] = useState<RiskLevel | 'all'>('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [isAuthRestored, setIsAuthRestored] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState('');

  const handleCalc = (val: string) => {
    if (val === 'C') {
      setCalcDisplay('');
    } else if (val === '=') {
      try {
        // eslint-disable-next-line no-eval
        const result = eval(calcDisplay);
        setCalcDisplay(String(result));
      } catch (e) {
        setCalcDisplay('Error');
        setTimeout(() => setCalcDisplay(''), 1500);
      }
    } else {
      setCalcDisplay(prev => prev + val);
    }
  };

  // Auth & Data Persistence
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setIsAuthenticated(true);
        setTeacherName(user.displayName || 'Profesor');
        const profile = await firebaseService.syncTeacherProfile();
        setTeacherProfile(profile);
      } else {
        setIsAuthenticated(false);
        setTeacherName('Profesor');
        setTeacherProfile(null);
        setStudents([]);
        setAssignments([]);
      }
      setIsAuthRestored(true);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      const unsubStudents = firebaseService.subscribeToStudents(setStudents);
      const unsubAssignments = firebaseService.subscribeToAssignments(setAssignments);
      
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const unsubAttendance = firebaseService.subscribeToAttendance(todayStr, setAttendanceRecords);

      return () => {
        unsubStudents();
        unsubAssignments();
        unsubAttendance();
      };
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedStudent) {
      const unsubObs = firebaseService.subscribeToObservations(selectedStudent.id, setCurrentObservations);
      return () => unsubObs();
    }
  }, [selectedStudent]);

  // Theme support
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (studentToDelete) {
      try {
        await firebaseService.deleteStudent(studentToDelete);
        if (selectedStudent?.id === studentToDelete) setSelectedStudent(null);
        setStudentToDelete(null);
      } catch (error) {
        alert('Error al eliminar el estudiante.');
      }
    }
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setStudentToDelete(id);
  };

  // Statistics
  const stats = useMemo(() => {
    const total = students.length;
    if (total === 0) return { total: 0, highRisk: 0, avgGrade: 0, prevAvg: 0, riskIndex: 0 };
    
    // Risk index based on general average (inverted scale: lower avg = higher risk index)
    const highRisk = students.filter(s => s.riskLevel === 'high').length;
    const avgGrade = Math.round(students.reduce((acc, s) => acc + (s.averageGrade || 0), 0) / total);
    
    // Equivalent in scale 20 (Venezuela/Peru/Etc)
    const grade20 = (avgGrade * 20) / 100;
    
    // Risk index as a percentage of students at risk
    const riskIndex = total > 0 ? Math.round((highRisk / total) * 100) : 0;

    return { total, highRisk, avgGrade, grade20, riskIndex };
  }, [students]);

  const genderData = useMemo(() => {
    const male = students.filter(s => s.gender?.toLowerCase() === 'masculino').length;
    const female = students.filter(s => s.gender?.toLowerCase() === 'femenino').length;
    
    // Si no hay datos, devolvemos valores por defecto para que la gráfica no se rompa
    return [
      { name: 'Masculino', value: male, color: '#3B82F6' },
      { name: 'Femenino', value: female, color: '#EC4899' }
    ];
  }, [students]);

  const chartData = useMemo(() => {
    const weekdays = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie'];
    return weekdays.map(day => {
      const dayIndex = weekdays.indexOf(day) + 1; // 1-5 for Mon-Fri
      const count = assignments.filter(a => a.date.getDay() === dayIndex).length;
      return { name: day, value: count || 0 };
    });
  }, [assignments]);

  const pieData = useMemo(() => [
    { name: 'Bajo', value: students.filter(s => s.riskLevel === 'low').length, color: '#10B981' },
    { name: 'Medio', value: students.filter(s => s.riskLevel === 'medium').length, color: '#F59E0B' },
    { name: 'Alto', value: students.filter(s => s.riskLevel === 'high').length, color: '#EF4444' },
  ], [students]);

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterRisk === 'all' || s.riskLevel === filterRisk;
    return matchesSearch && matchesFilter;
  });

  const handleDeepAnalysis = (student: Student) => {
    setSelectedStudent(student);
  };

  const handleExportToExcel = () => {
    try {
      if (students.length === 0) {
        alert('No hay estudiantes para exportar.');
        return;
      }

      const dataToExport = students.map(s => ({
        ID: s.id,
        Nombre: s.name,
        Email: s.email,
        Edad: s.age,
        Género: s.gender,
        'Promedio (%)': s.averageGrade,
        'Nivel de Riesgo': s.riskLevel === 'high' ? 'Alto' : s.riskLevel === 'medium' ? 'Medio' : 'Bajo',
        'Última Conexión': s.lastLogin
      }));

      const worksheet = utils.json_to_sheet(dataToExport);
      const workbook = utils.book_new();
      utils.book_append_sheet(workbook, worksheet, 'Estudiantes');
      
      // Auto-size columns (rough estimate)
      worksheet['!cols'] = Object.keys(dataToExport[0]).map(() => ({ wch: 20 }));

      const fileName = `Reporte_Estudiantes_${format(new Date(), 'yyyy-MM-dd_HHmm')}.xlsx`;
      writeFile(workbook, fileName);
    } catch (error) {
      console.error('Error exporting to Excel:', error);
    }
  };

  const handleImportExcel = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = utils.sheet_to_json(worksheet) as any[];

        const newStudents: Student[] = json.map((row, index) => {
          const genderInput = (row.Género || row.gender || '').toString().toLowerCase();
          let gender: 'Masculino' | 'Femenino' = 'Masculino';
          if (['femenino', 'femenina', 'mujer', 'f'].includes(genderInput)) {
            gender = 'Femenino';
          }

          return {
            id: row.ID?.toString() || row.id?.toString() || `imported-${Date.now()}-${index}`,
            name: row.Nombre || row.name || 'Sin nombre',
            email: row.Email || row.email || '',
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.Nombre || index}`,
            age: parseInt(row.Edad || row.age) || 20,
            gender,
            riskLevel: row['Nivel de Riesgo'] === 'Alto' ? 'high' : row['Nivel de Riesgo'] === 'Medio' ? 'medium' : 'low',
            riskTrend: 'stable',
            averageGrade: parseFloat(row['Promedio (%)'] || row.averageGrade) || 0,
            lastLogin: row['Última Conexión'] || row.lastLogin || format(new Date(), 'yyyy-MM-dd'),
            connectionTime: 0,
            lateAssignments: 0
          };
        });

        for (const student of newStudents) {
          await firebaseService.addStudent(student);
        }
        
        event.target.value = ''; // Reset input
      } catch (error) {
        console.error('Error reading Excel file:', error);
        alert('Error al procesar el archivo Excel. Asegúrese de que el formato sea correcto.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleAttendanceChange = async (studentId: string, status: 'present' | 'absent') => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    try {
      // Optimistic update could be added here for even better UX
      await firebaseService.saveAttendance(studentId, todayStr, status);
    } catch (e: any) {
      console.error(e);
      alert('Error al marcar asistencia. Verifique su conexión o permisos.');
    }
  };

  const handleAddObservation = async (content: string) => {
    if (!selectedStudent) return;
    try {
      await firebaseService.addObservation(selectedStudent.id, content);
    } catch (e) {
      console.error(e);
    }
  };

  if (!isAuthRestored) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-board-bg">
        <Loader2 className="animate-spin text-accent-text" size={48} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="flex min-h-screen bg-board-bg">
      <AnimatePresence>
        {isAddingStudent && (
          <AddStudentModal 
            onClose={() => setIsAddingStudent(false)} 
            onAdd={async (newStudent) => {
              const studentWithRisk = { ...newStudent, riskLevel: getRiskLevel(newStudent.averageGrade || 0) };
              await firebaseService.addStudent(studentWithRisk);
              setIsAddingStudent(false);
            }} 
          />
        )}
        {isGeneratingReport && (
          <div className="fixed inset-0 bg-board-ink/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 text-white">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center space-y-4">
              <Loader2 size={48} className="animate-spin mx-auto text-emerald-400" />
              <h2 className="text-2xl font-bold">Generando Reporte Académico</h2>
              <p className="opacity-50 text-sm">Compilando datos para el periodo {currentPeriod}...</p>
              <button 
                onClick={() => setIsGeneratingReport(false)}
                className="bg-white/10 px-6 py-2 rounded-full text-xs font-bold hover:bg-white/20 transition-colors"
              >
                Cancelar
              </button>
            </motion.div>
          </div>
        )}
        {studentToDelete && (
          <div className="fixed inset-0 bg-board-ink/90 backdrop-blur-md z-[110] flex items-center justify-center p-6 text-white">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-sm w-full bg-board-card text-board-ink p-8 rounded-3xl text-center space-y-6">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold">¿Eliminar Estudiante?</h3>
                <p className="text-sm opacity-50 mt-2">Esta acción no se puede deshacer de la base de datos de 2026.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStudentToDelete(null)} className="flex-1 px-4 py-3 bg-board-bg rounded-xl font-bold text-sm">Cancelar</button>
                <button onClick={confirmDelete} className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-bold text-sm">Eliminar</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className="w-64 border-r border-board-line flex flex-col bg-board-card/50 backdrop-blur-sm sticky top-0 h-screen">
        <div className="p-8 border-b border-board-line">
          <div className="flex items-center gap-3">
            <div className="bg-accent-bg p-1.5 rounded">
              <Zap size={20} className="text-accent-text" />
            </div>
            <h1 className="text-xl font-bold tracking-tighter text-board-ink">EduCore</h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {[
            { icon: LayoutDashboard, label: 'Dashboard' },
            { icon: Users, label: 'Estudiantes' },
            { icon: ClipboardList, label: 'Asistencia' },
            { icon: Calendar, label: 'Calendario' },
            { icon: Calculator, label: 'Calculadora' },
            { icon: Settings, label: 'Configuración' },
          ].map((item, i) => (
            <button 
              key={i}
              onClick={() => setCurrentView(item.label)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${currentView === item.label ? 'bg-accent-bg text-accent-text' : 'text-board-ink/60 hover:bg-board-ink/5'}`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-board-line space-y-4">
          <div className="px-4 py-2 bg-board-bg/50 rounded-xl space-y-1">
            <p className="text-[10px] font-bold opacity-40 uppercase">Sesión actual</p>
            <p className="text-[11px] font-mono font-bold leading-none">{format(sessionStartTime, 'HH:mm:ss', { locale: es })}</p>
            {teacherProfile?.previousLogin && (
              <>
                <p className="text-[10px] font-bold opacity-40 uppercase mt-2">Último ingreso</p>
                <p className="text-[11px] font-mono leading-none opacity-60">
                  {format(teacherProfile.previousLogin.toDate(), 'dd/MM/yy HH:mm', { locale: es })}
                </p>
              </>
            )}
          </div>
          
          <div className="flex items-center gap-3 px-4 py-3 border-t border-board-line/20 pt-4">
            <div className="w-8 h-8 rounded-full bg-accent-bg flex items-center justify-center text-accent-text text-[10px] font-bold">
              {teacherName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-bold truncate">{teacherName}</p>
              <p className="text-[10px] opacity-50 truncate">Docente Registrado</p>
            </div>
            <LogOut 
              size={14} 
              className="opacity-40 cursor-pointer hover:text-red-500 transition-colors" 
              onClick={() => signOut(auth)}
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        <header className="h-16 flex items-center justify-between px-10 border-b border-board-line bg-board-card/30 sticky top-0 z-[60] backdrop-blur-xl">
          <div className="flex items-center gap-6">
            <h2 className="font-serif italic text-lg tracking-tight text-board-ink">EduCore</h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" />
              <input 
                type="text" 
                placeholder="Buscar por nombre..." 
                className="bg-board-card/50 border border-board-line rounded-lg pl-9 pr-4 py-1.5 text-xs outline-none focus:ring-1 ring-board-ink/10 w-64 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </header>

        <div className="p-10 space-y-10">
          {currentView === 'Dashboard' && (
            <>
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-bold tracking-tighter">Bienvenido de nuevo, {teacherName}</h2>
                  <p className="text-sm opacity-50 mt-1">Se han detectado {stats.highRisk} estudiantes en estado crítico hoy.</p>
                </div>
                <div className="flex gap-4">
                  <label className="bg-board-card border border-board-line px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-board-bg transition-colors shadow-sm cursor-pointer">
                    <Upload size={18} />
                    Importar Excel
                    <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleImportExcel} />
                  </label>
                  <button 
                    onClick={handleExportToExcel}
                    className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-emerald-600 transition-colors shadow-sm"
                  >
                    <Download size={18} />
                    Exportar
                  </button>
                  <button 
                    onClick={() => setIsAddingStudent(true)}
                    className="bg-board-card border border-board-line px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-board-bg transition-colors shadow-sm"
                  >
                    <Users size={18} />
                    Agregar Estudiante
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-board-line bg-board-card">
                <StatCard title="Total Alumnos" value={stats.total} icon={Users} color="bg-board-ink/80" trend={0} />
                <StatCard 
                  title="Promedio General" 
                  value={`${stats.avgGrade}%`} 
                  subvalue={stats.total > 0 ? `(${stats.grade20.toFixed(1)}/20)` : '(0/20)'}
                  icon={BookOpen} 
                  color="bg-emerald-500" 
                  trend={0} 
                />
                <StatCard title="Índice de Riesgo" value={`${stats.riskIndex}%`} icon={AlertTriangle} color="bg-red-500" trend={0} />
                <StatCard title="Actividades" value={assignments.length} icon={Calendar} color="bg-blue-500" trend={0} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-10">
                  <div className="bg-board-card border border-board-line p-8 rounded-2xl shadow-sm">
                    <h3 className="font-bold flex items-center gap-2 mb-2">
                       Distribución de Actividades Semanales
                    </h3>
                    <p className="text-[10px] opacity-40 font-bold uppercase mb-8">Lunes a Viernes</p>
                    <div className="h-64">
                      {assignments.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.1} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: 'currentColor'}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: 'currentColor'}} dx={-5} />
                            <RechartsTooltip 
                                contentStyle={{background: 'var(--board-card)', border: '1px solid var(--board-line)', borderRadius: '12px'}}
                            />
                            <Bar dataKey="value" fill="var(--board-ink)" radius={[4, 4, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-board-line rounded-xl text-center p-8">
                            <p className="text-xs font-bold opacity-30 uppercase tracking-widest leading-loose">
                                No hay actividades programadas<br/>Cree asignaciones en el Calendario
                            </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-10">
                  <div className="bg-board-card border border-board-line p-8 rounded-2xl text-center shadow-sm">
                    <h3 className="font-bold text-left text-sm mb-6 uppercase tracking-widest opacity-40">Salud del Curso</h3>
                    <div className="h-64 relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={pieData} innerRadius={60} outerRadius={80} paddingAngle={8} dataKey="value">
                            {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-2xl font-mono font-bold">{students.filter(s => s.riskLevel === 'high').length}</span>
                        <span className="text-[10px] font-bold uppercase opacity-40">Alerta Roja</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <BrainCircuit size={20} className="text-amber-600" />
                      <h3 className="font-bold text-sm">Resumen de Riesgo (IA)</h3>
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-200/70 leading-relaxed italic">
                      "La tendencia de riesgo ha disminuido un 5% respecto a la semana pasada, siendo el bajo rendimiento en evaluaciones el mayor predictor de riesgo en este cohorte 2026."
                    </p>
                  </div>

                  <div className="bg-board-card border border-board-line p-8 rounded-2xl shadow-sm">
                    <h3 className="font-bold text-sm mb-6 uppercase tracking-widest opacity-40">Distribución por Género</h3>
          <div className="h-48 relative">
            {students.length > 0 && (genderData[0].value > 0 || genderData[1].value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={genderData} 
                    innerRadius={40} 
                    outerRadius={60} 
                    paddingAngle={5} 
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={800}
                  >
                    {genderData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full opacity-20 italic text-xs">
                {students.length === 0 ? "Sin estudiantes" : "Datos de género incompletos"}
              </div>
            )}
          </div>
                    <div className="mt-4 flex justify-center gap-6 text-[10px] font-bold uppercase opacity-60">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        Masculino ({genderData[0].value})
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-pink-500"></div>
                        Femenino ({genderData[1].value})
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="bg-board-card border border-board-line p-8 rounded-2xl shadow-sm md:col-span-1">
                   <h3 className="font-bold text-sm mb-6 uppercase tracking-widest opacity-40">Resumen de Matrícula</h3>
                   <div className="space-y-6">
                     <div className="flex justify-between items-center">
                       <span className="text-sm opacity-60">Estudiantes Activos</span>
                       <span className="font-mono font-bold">{stats.total}</span>
                     </div>
                     <div className="w-full bg-board-bg h-2 rounded-full overflow-hidden">
                       <div className="bg-emerald-500 h-full" style={{ width: '100%' }}></div>
                     </div>
                     
                     <div className="flex justify-between items-center pt-2">
                       <span className="text-sm opacity-60">Promedio de Edad</span>
                       <span className="font-mono font-bold">
                         {students.length > 0 ? (students.reduce((acc, s) => acc + s.age, 0) / students.length).toFixed(1) : 0} años
                       </span>
                     </div>
                   </div>
                </div>

                <div className="bg-board-card border border-board-line p-8 rounded-2xl shadow-sm md:col-span-2">
                  <h3 className="font-bold text-sm mb-6 uppercase tracking-widest opacity-40">Métricas de Rendimiento por Categoría</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="text-center space-y-2 p-4 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl">
                      <p className="text-[10px] font-bold opacity-40 uppercase">Excelencia</p>
                      <p className="text-2xl font-mono font-bold text-emerald-600">{students.filter(s => s.averageGrade >= 90).length}</p>
                      <p className="text-[9px] opacity-40 leading-tight">Estudiantes con promedio ≥ 90%</p>
                    </div>
                    <div className="text-center space-y-2 p-4 bg-amber-50 dark:bg-amber-950/20 rounded-xl">
                      <p className="text-[10px] font-bold opacity-40 uppercase">Regular</p>
                      <p className="text-2xl font-mono font-bold text-amber-600">{students.filter(s => s.averageGrade >= 70 && s.averageGrade < 90).length}</p>
                      <p className="text-[9px] opacity-40 leading-tight">Estudiantes con promedio 70-89%</p>
                    </div>
                    <div className="text-center space-y-2 p-4 bg-red-50 dark:bg-red-950/20 rounded-xl">
                      <p className="text-[10px] font-bold opacity-40 uppercase">Deficiente</p>
                      <p className="text-2xl font-mono font-bold text-red-600">{students.filter(s => s.averageGrade < 70).length}</p>
                      <p className="text-[9px] opacity-40 leading-tight">Estudiantes con promedio &lt; 70%</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {currentView === 'Estudiantes' && (
            <div className="bg-board-card border border-board-line rounded-2xl shadow-sm overflow-hidden">
               <div className="p-8 border-b border-board-line flex justify-between items-center">
                 <h2 className="text-2xl font-bold tracking-tighter text-board-ink">EduCore • Estudiantes</h2>
                 <div className="flex gap-4">
                   <label className="flex items-center gap-2 bg-board-card border border-board-line px-4 py-2 rounded-lg text-sm font-bold hover:bg-board-bg transition-all shadow-sm cursor-pointer">
                     <Upload size={16} />
                     Importar Excel
                     <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleImportExcel} />
                   </label>
                   <button 
                      onClick={handleExportToExcel}
                      className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-lg text-sm font-bold hover:bg-emerald-100 transition-all shadow-sm"
                   >
                     <Download size={16} />
                     Exportar Excel
                   </button>
                   <button onClick={() => setIsAddingStudent(true)} className="bg-accent-bg text-accent-text px-4 py-2 rounded-lg text-sm font-bold shadow-md hover:scale-[1.02] transition-transform">Agregar Nuevo</button>
                 </div>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead className="bg-board-bg/50">
                     <tr>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Estudiante</th>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Status Riesgo</th>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Promedio</th>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40 text-right pr-20">Acciones</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-board-line">
                     {filteredStudents.map(student => (
                       <tr key={student.id} className="hover:bg-board-bg transition-colors">
                         <td className="px-8 py-4">
                           <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-lg bg-board-ink/5 border border-board-line flex items-center justify-center font-bold text-xs">
                               {student.name.charAt(0)}
                             </div>
                             <div>
                               <p className="text-sm font-bold">{student.name}</p>
                               <p className="text-xs opacity-50">{student.gender}, {student.age} años</p>
                             </div>
                           </div>
                         </td>
                         <td className="px-8 py-4"><Badge level={student.riskLevel} /></td>
                         <td className="px-8 py-4 font-mono font-bold">{student.averageGrade}%</td>
                         <td className="px-8 py-4">
                            <div className="flex gap-4 justify-end">
                              <button 
                                onClick={() => handleDeepAnalysis(student)} 
                                className="flex items-center gap-2 px-3 py-1.5 hover:bg-board-ink hover:text-white rounded-lg transition-all text-xs font-bold"
                              >
                                <BrainCircuit size={14} />
                                Analizar
                              </button>
                              <button 
                                onClick={(e) => handleDeleteClick(student.id, e)} 
                                className="flex items-center gap-2 px-3 py-1.5 hover:bg-red-500 hover:text-white rounded-lg text-red-500 transition-all text-xs font-bold border border-red-200"
                              >
                                <X size={14} />
                                ELIMINAR
                              </button>
                            </div>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
                 {filteredStudents.length === 0 && (
                   <div className="p-20 text-center opacity-30 italic">No se encontraron estudiantes que coincidan con la búsqueda.</div>
                 )}
               </div>
            </div>
          )}

          {currentView === 'Asistencia' && (
            <div className="bg-board-card border border-board-line rounded-2xl shadow-sm overflow-hidden">
               <div className="p-8 border-b border-board-line flex justify-between items-center">
                 <div className="flex flex-col">
                   <h2 className="text-2xl font-bold tracking-tighter text-board-ink">Control de Asistencia</h2>
                   <p className="text-sm opacity-50">{format(new Date(), 'EEEE, d MMMM yyyy', { locale: es })}</p>
                 </div>
                 <div className="flex items-center gap-4 bg-board-bg p-2 rounded-xl border border-board-line shadow-inner">
                    <div className="flex items-center gap-2 px-4 border-r border-board-line">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
                      <span className="text-xs font-bold font-mono">{attendanceRecords.filter(r => r.status === 'present').length} Presentes</span>
                    </div>
                    <div className="flex items-center gap-2 px-4">
                      <div className="w-2 h-2 rounded-full bg-red-400"></div>
                      <span className="text-xs font-bold font-mono">{attendanceRecords.filter(r => r.status === 'absent').length} Ausentes</span>
                    </div>
                 </div>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead className="bg-board-bg/50">
                     <tr>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Estudiante</th>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Asistencia</th>
                       <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold opacity-40">Observaciones</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-board-line">
                     {filteredStudents.map(student => {
                       const record = attendanceRecords.find(r => r.studentId === student.id);
                       return (
                         <tr key={student.id} className="hover:bg-board-bg transition-colors">
                           <td className="px-8 py-4">
                             <div className="flex items-center gap-4">
                               <div className="w-8 h-8 rounded-lg bg-board-ink/5 border border-board-line flex items-center justify-center font-bold text-xs">
                                 {student.name.charAt(0)}
                               </div>
                               <div>
                                 <p className="text-sm font-bold">{student.name}</p>
                                 <p className="text-[10px] opacity-40 font-mono tracking-tighter uppercase">{student.gender}</p>
                               </div>
                             </div>
                           </td>
                           <td className="px-8 py-4">
                             <div className="flex gap-2">
                               <button 
                                 onClick={() => handleAttendanceChange(student.id, 'present')}
                                 className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ${record?.status === 'present' ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-board-card border border-board-line opacity-40 hover:opacity-100'}`}
                               >
                                 PRESENTE
                               </button>
                               <button 
                                 onClick={() => handleAttendanceChange(student.id, 'absent')}
                                 className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ${record?.status === 'absent' ? 'bg-red-500 text-white shadow-red-500/20' : 'bg-board-card border border-board-line opacity-40 hover:opacity-100'}`}
                               >
                                 AUSENTE
                               </button>
                             </div>
                           </td>
                           <td className="px-8 py-4">
                              <span className="text-[10px] opacity-30 font-serif italic">Sin notas para hoy</span>
                           </td>
                         </tr>
                       );
                     })}
                   </tbody>
                 </table>
               </div>
            </div>
          )}

          {currentView === 'Calculadora' && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-sm mx-auto">
              <div className="bg-board-card border border-board-line rounded-3xl shadow-2xl overflow-hidden">
                <div className="p-6 bg-slate-950 text-white space-y-1">
                  <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest text-right">Calculadora EduCore</p>
                  <div className="text-3xl font-mono font-bold text-right overflow-hidden h-10 flex items-center justify-end">
                    {calcDisplay || '0'}
                  </div>
                </div>
                <div className="p-4 grid grid-cols-4 gap-2 bg-board-card">
                  {['C', '(', ')', '/'].map(btn => (
                    <button 
                      key={btn}
                      onClick={() => handleCalc(btn)}
                      className="aspect-square rounded-xl bg-board-bg border border-board-line text-sm font-bold hover:bg-board-line transition-colors text-board-ink flex items-center justify-center"
                    >
                      {btn}
                    </button>
                  ))}
                  {['7', '8', '9', '*'].map(btn => (
                    <button 
                      key={btn}
                      onClick={() => handleCalc(btn)}
                      className="aspect-square rounded-xl bg-board-card border border-board-line text-sm font-bold hover:bg-board-bg transition-colors text-board-ink flex items-center justify-center"
                    >
                      {btn}
                    </button>
                  ))}
                  {['4', '5', '6', '-'].map(btn => (
                    <button 
                      key={btn}
                      onClick={() => handleCalc(btn)}
                      className="aspect-square rounded-xl bg-board-card border border-board-line text-sm font-bold hover:bg-board-bg transition-colors text-board-ink flex items-center justify-center"
                    >
                      {btn}
                    </button>
                  ))}
                  {['1', '2', '3', '+'].map(btn => (
                    <button 
                      key={btn}
                      onClick={() => handleCalc(btn)}
                      className="aspect-square rounded-xl bg-board-card border border-board-line text-sm font-bold hover:bg-board-bg transition-colors text-board-ink flex items-center justify-center"
                    >
                      {btn}
                    </button>
                  ))}
                  <button 
                    onClick={() => handleCalc('0')}
                    className="col-span-2 rounded-xl bg-board-card border border-board-line text-sm font-bold hover:bg-board-bg transition-colors text-board-ink flex items-center justify-center"
                  >
                    0
                  </button>
                  <button 
                    onClick={() => handleCalc('.')}
                    className="aspect-square rounded-xl bg-board-card border border-board-line text-sm font-bold hover:bg-board-bg transition-colors text-board-ink flex items-center justify-center"
                  >
                    .
                  </button>
                  <button 
                    onClick={() => handleCalc('=')}
                    className="aspect-square rounded-xl bg-accent-bg text-accent-text text-sm font-bold hover:opacity-90 transition-opacity flex items-center justify-center shadow-sm"
                  >
                    =
                  </button>
                </div>
              </div>
              <div className="mt-8 p-6 bg-board-card/50 border border-dashed border-board-line rounded-2xl text-center">
                 <p className="text-[10px] font-bold opacity-30 uppercase tracking-widest leading-loose">
                   Use esta herramienta para cálculos rápidos de porcentajes, promedios y conversiones de notas.
                 </p>
              </div>
            </motion.div>
          )}

          {currentView === 'Configuración' && (
            <div className="bg-board-card border border-board-line rounded-2xl shadow-sm p-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tighter mb-8">Personalización del Sistema</h2>
              <div className="space-y-8">
                <section className="space-y-4">
                  <h3 className="text-xs uppercase font-bold tracking-widest opacity-40">Tema de Interfaz</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { id: 'light', label: 'Claro', icon: Sun },
                      { id: 'dark', label: 'Oscuro', icon: Moon },
                      { id: 'system', label: 'Sistema', icon: Monitor }
                    ].map(t => (
                      <button 
                        key={t.id}
                        onClick={() => setTheme(t.id as any)}
                        className={`p-6 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all ${theme === t.id ? 'border-board-ink bg-board-bg ring-2 ring-board-ink/20' : 'border-board-line hover:border-board-ink/30 bg-transparent'}`}
                      >
                        <t.icon size={24} className={theme === t.id ? 'text-board-ink' : 'opacity-40'} />
                        <span className={`text-xs font-bold ${theme === t.id ? 'text-board-ink' : 'opacity-40'}`}>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-4">
                  <h3 className="text-xs uppercase font-bold tracking-widest opacity-40">Notificaciones</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-4 rounded-xl border border-board-line">
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-board-ink" />
                      <span className="text-sm">Alertas automáticas de riesgo crítico</span>
                    </label>
                    <label className="flex items-center gap-3 p-4 rounded-xl border border-board-line">
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-board-ink" />
                      <span className="text-sm">Resumen semanal por IA</span>
                    </label>
                  </div>
                </section>
              </div>
            </div>
          )}

          {currentView === 'Calendario' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <CalendarComponent 
                assignments={assignments} 
                onAddAssignment={async (a) => {
                  await firebaseService.addAssignment(a);
                }}
                onRemoveAssignment={async (id) => {
                  await firebaseService.removeAssignment(id);
                }}
              />
            </motion.div>
          )}

          {currentView === 'Mensajes' && (
            <div className="h-[60vh] flex flex-col items-center justify-center text-center p-10">
              <div className="p-8 rounded-full bg-board-line/50 mb-6 text-board-ink/20">
                <Mail size={64} />
              </div>
              <h2 className="text-2xl font-bold text-board-ink">Próximamente</h2>
              <p className="max-w-xs mt-2 text-board-ink/60">El módulo de comunicación directa con padres y alumnos estará disponible pronto.</p>
            </div>
          )}
        </div>
      </main>

      {/* Side Detail Panel (AI Analysis) */}
      <AnimatePresence>
        {selectedStudent && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedStudent(null)}
              className="fixed inset-0 bg-board-ink/40 backdrop-blur-sm z-[90]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-xl bg-board-card z-[100] shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-board-line flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent-bg text-accent-text flex items-center justify-center font-bold text-xl">
                    {selectedStudent.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">{selectedStudent.name}</h2>
                    <p className="text-xs opacity-50">{selectedStudent.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => handleDeleteClick(selectedStudent.id, e)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 text-xs font-bold"
                  >
                    <X size={18} />
                    ELIMINAR
                  </button>
                  <button 
                    onClick={() => setSelectedStudent(null)}
                    className="p-2 hover:bg-board-bg rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10">
                {/* Stats in Detail */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-board-bg/30 rounded-xl border border-board-line/50">
                    <p className="text-[10px] uppercase font-bold opacity-40 mb-1">Calificación Actual</p>
                    <p className="text-2xl font-mono font-bold">{selectedStudent.averageGrade}%</p>
                  </div>
                  <div className="p-4 bg-board-bg/30 rounded-xl border border-board-line/50">
                    <p className="text-[10px] uppercase font-bold opacity-40 mb-1">Status de Riesgo</p>
                    <div className="mt-1">
                      <Badge level={selectedStudent.riskLevel} />
                    </div>
                  </div>
                  <div className="p-4 bg-board-bg/30 rounded-xl border border-board-line/50 col-span-2">
                    <p className="text-[10px] uppercase font-bold opacity-40 mb-1">Edad / Género</p>
                    <p className="text-lg font-bold tracking-tight">{selectedStudent.age} años • {selectedStudent.gender}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-board-line pb-4">
                    <h3 className="font-bold flex items-center gap-2">
                      <ClipboardList size={18} className="text-accent-text" /> 
                      Observador del Alumno
                    </h3>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="relative">
                      <textarea 
                        id="obs-content"
                        placeholder="Escribe una observación pedagógica o conductual..."
                        className="w-full bg-board-bg/50 border border-board-line rounded-xl p-4 text-sm outline-none focus:ring-1 ring-board-ink/10 h-24 resize-none transition-all placeholder:opacity-40"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            const target = e.target as HTMLTextAreaElement;
                            if (target.value.trim()) {
                              handleAddObservation(target.value.trim());
                              target.value = '';
                            }
                          }
                        }}
                      ></textarea>
                      <p className="absolute bottom-3 right-4 text-[9px] font-bold opacity-30 uppercase tracking-widest">Presiona Enter para guardar</p>
                    </div>

                    <div className="space-y-3">
                      {currentObservations.length > 0 ? (
                        currentObservations.sort((a,b) => b.date - a.date).map((obs) => (
                          <div key={obs.id} className="p-4 bg-board-card border border-board-line rounded-xl shadow-sm space-y-2 group transition-all hover:border-board-ink/20">
                            <div className="flex justify-between items-center">
                              <span className="text-[9px] font-bold font-mono opacity-40 text-accent-text">
                                {format(obs.date, 'dd MMM yyyy • HH:mm', { locale: es })}
                              </span>
                              <div className="w-1.5 h-1.5 rounded-full bg-accent-bg group-hover:scale-150 transition-transform"></div>
                            </div>
                            <p className="text-sm leading-relaxed text-board-ink/80">{obs.content}</p>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 border-2 border-dashed border-board-line rounded-2xl flex flex-col items-center justify-center text-center p-8 opacity-40">
                           <FileText size={32} className="mb-4 opacity-20" />
                           <p className="text-xs font-bold uppercase tracking-widest mb-1">Sin registros</p>
                           <p className="text-[10px] leading-relaxed">No se han ingresado observaciones para este estudiante aún.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
