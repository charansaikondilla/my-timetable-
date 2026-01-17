import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Task } from './types';

const COLOR_PALETTE = [
  { name: 'Red', bg: 'bg-red-600', text: 'text-red-600', shadow: 'rgba(239, 68, 68, 0.4)', orb: 'from-white via-red-100 to-red-400' },
  { name: 'Rose', bg: 'bg-rose-600', text: 'text-rose-600', shadow: 'rgba(225, 29, 72, 0.4)', orb: 'from-white via-rose-100 to-rose-400' },
  { name: 'Indigo', bg: 'bg-indigo-600', text: 'text-indigo-600', shadow: 'rgba(79, 70, 229, 0.4)', orb: 'from-white via-indigo-100 to-indigo-400' },
  { name: 'Emerald', bg: 'bg-emerald-600', text: 'text-emerald-600', shadow: 'rgba(16, 185, 129, 0.4)', orb: 'from-white via-emerald-100 to-emerald-400' },
  { name: 'Amber', bg: 'bg-amber-500', text: 'text-amber-500', shadow: 'rgba(245, 158, 11, 0.4)', orb: 'from-white via-amber-100 to-amber-400' },
];

interface ScheduledTask {
  id: string;
  text: string;
  triggerTime: string; // HH:mm format
}

// Sound Assets
const SOUNDS = {
  ALARM: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
  HOURLY_CHIME: 'https://assets.mixkit.co/active_storage/sfx/1271/1271-preview.mp3',
  AMBIENT_MUSIC: 'https://assets.mixkit.co/active_storage/state2/sfx/209/209-preview.mp3', // Gentle tech ambient
  CONFIRM: 'https://assets.mixkit.co/active_storage/sfx/1114/1114-preview.mp3' // Success chime
};

const App: React.FC = () => {
  const [hourOffset, setHourOffset] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [taskInput, setTaskInput] = useState('');
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', text: 'Deep Work Session', completed: false, createdAt: Date.now(), hourOffset: 0 },
    { id: '2', text: 'Review 3D Space', completed: true, createdAt: Date.now(), hourOffset: 0 },
  ]);

  // Reminder/Scheduling State
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderText, setReminderText] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [alarmActive, setAlarmActive] = useState<ScheduledTask | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }, []);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [timeProgress, setTimeProgress] = useState(0);

  // Audio Refs
  const notificationSound = useRef<HTMLAudioElement | null>(null);
  const hourlyChime = useRef<HTMLAudioElement | null>(null);
  const ambientMusic = useRef<HTMLAudioElement | null>(null);
  const confirmationSound = useRef<HTMLAudioElement | null>(null);

  // Initialize sounds
  useEffect(() => {
    notificationSound.current = new Audio(SOUNDS.ALARM);
    hourlyChime.current = new Audio(SOUNDS.HOURLY_CHIME);
    ambientMusic.current = new Audio(SOUNDS.AMBIENT_MUSIC);
    confirmationSound.current = new Audio(SOUNDS.CONFIRM);
    if (ambientMusic.current) {
      ambientMusic.current.loop = true;
      ambientMusic.current.volume = 0.3; // Lower volume for background
    }
  }, []);

  // Handle Music Playback
  useEffect(() => {
    if (ambientMusic.current) {
      if (isPlaying) {
        // User interaction check is still needed, handled by clicking 'play' usually
        ambientMusic.current.play().catch(e => console.log('Music autoplay blocked', e));
      } else {
        ambientMusic.current.pause();
      }
    }
  }, [isPlaying]);

  // Ref to access state inside interval without resetting it
  const scheduledTasksRef = useRef<ScheduledTask[]>([]);

  // Keep ref synced with state
  useEffect(() => {
    scheduledTasksRef.current = scheduledTasks;
  }, [scheduledTasks]);

  // Update time progress and check for scheduled tasks and hourly chimes
  useEffect(() => {
    const ticker = setInterval(() => {
      const now = new Date();
      setTimeProgress((now.getMinutes() * 60 + now.getSeconds()) / 3600);

      const hours = now.getHours();
      const minutes = now.getMinutes();

      // --- HOURLY TRANSITION LOGIC ---
      if (minutes === 0 && now.getSeconds() === 0) {
        // 1. Play chime
        if (hourlyChime.current) {
          hourlyChime.current.currentTime = 0;
          hourlyChime.current.play().catch(() => { });
        }

        // 2. Play notification if enabled
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Crimson Harmony', { body: `It is now ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` });
        }

        // 3. Move to next hour (Reset offset if user was looking at previous hours)
        setHourOffset(0);
      }

      // --- ALARM LOGIC ---
      // Force 24-hour format HH:mm matching the input type="time" value
      const hoursStr = hours.toString().padStart(2, '0');
      const minutesStr = minutes.toString().padStart(2, '0');
      const currentTimeString = `${hoursStr}:${minutesStr}`;

      const prev = scheduledTasksRef.current;
      const due = prev.filter(st => st.triggerTime === currentTimeString);

      if (due.length > 0) {
        const task = due[0];
        setAlarmActive(task);

        if (notificationSound.current) {
          notificationSound.current.loop = true;
          notificationSound.current.currentTime = 0;
          notificationSound.current.play().catch(e => console.log('Audio play blocked:', e));
        }

        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Crimson Harmony', { body: `It's time for: ${task.text}` });
        }

        setTasks(current => [{
          id: task.id,
          text: `[Scheduled] ${task.text}`,
          completed: false,
          createdAt: Date.now(),
          hourOffset: 0
        }, ...current]);

        setScheduledTasks(current => current.filter(st => st.triggerTime !== currentTimeString));
      }
    }, 1000);
    return () => clearInterval(ticker);
  }, []); // Empty dependency array = stable interval

  const dismissAlarm = () => {
    if (notificationSound.current) {
      notificationSound.current.pause();
      notificationSound.current.currentTime = 0;
    }
    setAlarmActive(null);
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = isTouch ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    const xPos = (clientX / window.innerWidth - 0.5) * 15;
    const yPos = (clientY / window.innerHeight - 0.5) * -15;
    setTilt({ x: xPos, y: yPos });
  };

  const currentTheme = useMemo(() => {
    // Calculate index based on ACTUAL hour + user offset
    // This ensures that 9am is different from 10am even if offset is 0
    const nowHour = new Date().getHours();
    const effectiveHour = nowHour + hourOffset;
    const index = ((effectiveHour % COLOR_PALETTE.length) + COLOR_PALETTE.length) % COLOR_PALETTE.length;
    return COLOR_PALETTE[index];
  }, [hourOffset, timeProgress]);

  const currentHourDate = new Date();
  currentHourDate.setHours(currentHourDate.getHours() + hourOffset);
  const hourLabel = currentHourDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  const nextHourLabel = new Date(currentHourDate.getTime() + 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  const filteredTasks = tasks.filter(t => t.hourOffset === hourOffset);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) return;
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      text: taskInput.trim(),
      completed: false,
      createdAt: Date.now(),
      hourOffset: hourOffset
    };
    setTasks([newTask, ...tasks]);
    setTaskInput('');
  };

  const addScheduledTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderText.trim() || !reminderTime) return;
    const newScheduled: ScheduledTask = {
      id: Math.random().toString(36).substr(2, 9),
      text: reminderText.trim(),
      triggerTime: reminderTime
    };
    setScheduledTasks([...scheduledTasks, newScheduled]);
    setReminderText('');
    setReminderTime('');
    setShowReminderForm(false);

    // Play sound
    if (confirmationSound.current) {
      confirmationSound.current.currentTime = 0;
      confirmationSound.current.play().catch(() => { });
    }

    // Show Toast
    setToastMessage('Target Locked: Reminder Set');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  return (
    <div
      className={`h-[100dvh] w-screen ${currentTheme.bg} transition-colors duration-1000 flex flex-col items-center justify-center p-4 relative overflow-hidden`}
      onMouseMove={handleMouseMove}
      onTouchMove={handleMouseMove}
    >
      {/* 3D BACKGROUND */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[15%] left-[10%] w-72 h-72 bg-white/10 rounded-full blur-[100px] animate-pulse-glow" />
        <div className="absolute top-[60%] right-[5%] w-64 h-64 bg-white/5 rounded-full blur-[80px] animate-pulse-glow" />
      </div>

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 z-[200] bg-white text-black px-8 py-3 rounded-full font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(255,255,255,0.4)] animate-in fade-in slide-in-from-top-4 duration-300 flex items-center gap-3">
          <i className="fa-solid fa-circle-check text-green-500 text-lg"></i>
          {toastMessage}
        </div>
      )}

      {/* SCHEDULE ICON (CLOCK) */}
      <div
        className="absolute top-8 right-8 z-50 flex flex-col items-center gap-2 group"
        style={{ transform: `translateZ(100px) translateY(${tilt.y}px)` }}
      >
        <button
          onClick={() => setShowReminderForm(!showReminderForm)}
          className={`w-10 h-10 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white text-lg shadow-2xl transition-all hover:scale-110 active:scale-95 ${showReminderForm ? 'bg-white text-red-600' : ''}`}
        >
          <i className={`fa-solid ${showReminderForm ? 'fa-xmark' : 'fa-clock'}`}></i>
          {scheduledTasks.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-white text-red-600 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-red-600">
              {scheduledTasks.length}
            </span>
          )}
        </button>
        <span className="text-white/50 text-[9px] font-black tracking-[0.3em] uppercase group-hover:opacity-100 opacity-0 transition-opacity">Schedule</span>

        {/* SCHEDULER FORM OVERLAY */}
        {showReminderForm && (
          <div className="absolute top-16 w-72 bg-white/20 backdrop-blur-3xl border border-white/30 rounded-[2rem] p-5 shadow-2xl z-[60] animate-in fade-in zoom-in duration-300">
            <form onSubmit={addScheduledTask} className="flex flex-col gap-3">
              <p className="text-white text-[10px] font-black uppercase tracking-widest text-center mb-1">New Reminder</p>
              <input
                type="text"
                value={reminderText}
                onChange={e => setReminderText(e.target.value)}
                placeholder="Task description..."
                className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white text-sm focus:outline-none placeholder:text-white/40"
              />
              <input
                type="time"
                value={reminderTime}
                onChange={e => setReminderTime(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white text-sm focus:outline-none [color-scheme:dark] w-full"
                required
              />
              <button
                type="submit"
                className="bg-white text-red-600 font-black py-2 rounded-xl text-xs uppercase tracking-widest hover:bg-opacity-90 transition-all"
              >
                Set Schedule
              </button>
            </form>
            <div className="mt-4 pt-4 border-t border-white/10 max-h-48 overflow-y-auto">
              <div className="flex justify-between items-center mb-2">
                <span className="text-white/40 text-[9px] font-black uppercase tracking-wider">Upcoming</span>
                <button
                  type="button"
                  onClick={() => {
                    if (notificationSound.current) {
                      notificationSound.current.currentTime = 0;
                      notificationSound.current.play();
                      // Stop after 2 seconds to just test
                      setTimeout(() => notificationSound.current?.pause(), 2000);
                    }
                  }}
                  className="text-[9px] text-red-400 hover:text-white underline cursor-pointer"
                >
                  Test Sound
                </button>
              </div>

              {scheduledTasks.length === 0 ? (
                <p className="text-white/30 text-[9px] italic text-center py-2">No upcoming alerts</p>
              ) : (
                scheduledTasks.map(st => {
                  // Calculate time remaining
                  const now = new Date();
                  const [h, m] = st.triggerTime.split(':').map(Number);
                  const target = new Date();
                  target.setHours(h, m, 0, 0);
                  if (target < now) target.setDate(target.getDate() + 1);
                  const diffMins = Math.round((target.getTime() - now.getTime()) / 60000);

                  return (
                    <div key={st.id} className="flex justify-between items-center text-[10px] text-white/80 py-2 border-b border-white/5 last:border-0">
                      <div className="flex flex-col">
                        <span className="font-bold">{st.text}</span>
                        <span className="text-[8px] opacity-50">{diffMins < 1 ? 'Due very soon' : `In ${diffMins} min`}</span>
                      </div>
                      <span className="font-mono bg-white/10 px-1.5 py-0.5 rounded text-[9px]">{st.triggerTime}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ALARM OVERLAY */}
      {alarmActive && (
        <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-red-600 rounded-full p-8 animate-bounce mb-8 shadow-[0_0_100px_rgba(220,38,38,0.6)]">
            <i className="fa-solid fa-bell text-6xl text-white animate-shake"></i>
          </div>
          <h2 className="text-white text-4xl font-black tracking-tighter mb-2 drop-shadow-lg text-center px-4">{alarmActive.text}</h2>
          <p className="text-white/60 text-lg font-bold uppercase tracking-[0.5em] mb-12">Time Reached</p>

          <button
            onClick={dismissAlarm}
            className="bg-white text-red-600 px-12 py-4 rounded-full font-black text-xl hover:scale-110 active:scale-95 transition-all shadow-2xl uppercase tracking-widest"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* THE SPATIAL INTERACTIVE CARD */}
      <div
        style={{
          transform: `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          transition: 'transform 0.15s cubic-bezier(0.2, 0, 0.2, 1)'
        }}
        className="relative w-full h-full max-w-lg bg-white/10 backdrop-blur-[80px] border border-white/30 rounded-[4rem] p-8 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.6)] flex flex-col gap-6 z-10"
      >

        {/* TIME CENTER */}
        <div className="pt-10 text-center relative" style={{ transform: 'translateZ(80px)' }}>
          <div className="relative inline-block px-12">
            <h1 className="text-white text-7xl font-black tracking-tighter drop-shadow-[0_15px_15px_rgba(0,0,0,0.3)] select-none">
              {hourLabel.split(' ')[0]}
              <span className="text-3xl opacity-50 ml-2">{hourLabel.split(' ')[1]}</span>
            </h1>

            {/* Time Progress Bar */}
            <div className="mt-4 w-full h-1 bg-white/10 rounded-full overflow-hidden relative">
              <div
                className="absolute left-0 top-0 h-full bg-white transition-all duration-1000 ease-linear shadow-[0_0_10px_white]"
                style={{ width: `${timeProgress * 100}%` }}
              />
            </div>
            <p className="mt-2 text-white/50 text-[10px] font-black uppercase tracking-[0.5em]">
              Window until {nextHourLabel.split(' ')[0]}
            </p>
          </div>
        </div>

        {/* TASK MODULE */}
        <div className="flex-1 flex flex-col gap-6 overflow-hidden" style={{ transform: 'translateZ(40px)' }}>
          <div className="flex items-center justify-between px-2">
            <div className="flex flex-col">
              <span className="text-white text-[11px] font-black uppercase tracking-[0.4em] opacity-80">Focus Agenda</span>
              <span className="text-white/40 text-[9px] font-bold uppercase">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
            </div>
            <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-white text-[10px] font-black">
              {filteredTasks.filter(t => !t.completed).length} REMAINING
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2 task-list">
            {filteredTasks.map(task => (
              <div
                key={task.id}
                className={`flex items-center justify-between p-6 rounded-[2.5rem] border transition-all duration-500 group ${task.completed
                  ? 'bg-white/5 border-transparent opacity-40 scale-[0.97] task-complete-anim'
                  : 'bg-white/10 border-white/20 shadow-xl hover:bg-white/20'
                  }`}
              >
                <div className="flex items-center gap-5 flex-1">
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-white border-white' : 'border-white/30 hover:border-white active:scale-90'
                      }`}
                  >
                    {task.completed && <i className={`fa-solid fa-check ${currentTheme.text} text-base`}></i>}
                  </button>
                  <span className={`text-lg text-white font-bold tracking-tight ${task.completed ? 'line-through opacity-40' : ''}`}>
                    {task.text}
                  </span>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-white transition-all p-2"
                >
                  <i className="fa-solid fa-circle-minus text-xl"></i>
                </button>
              </div>
            ))}

            {filteredTasks.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center py-12 gap-6 opacity-30">
                <div className="w-24 h-24 rounded-full border border-dashed border-white/40 flex items-center justify-center animate-spin-slow">
                  <i className="fa-solid fa-atom text-4xl"></i>
                </div>
                <p className="tracking-[0.6em] uppercase text-[10px] font-black">No Active Intentions</p>
              </div>
            )}
            {/* NEW SMALL SCROLL-INTEGRATED INPUT */}
            <form onSubmit={addTask} className="mt-4 pb-2 px-1">
              <div className="relative group">
                <input
                  type="text"
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  placeholder="Add new intention..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-bold focus:outline-none focus:bg-white/10 focus:border-white/30 transition-all placeholder:text-white/20"
                />
                <button
                  type="submit"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white text-white hover:text-black w-8 h-8 rounded-lg flex items-center justify-center transition-all active:scale-90`}
                >
                  <i className="fa-solid fa-plus text-xs"></i>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* NAV & MUSIC ORB */}
        <div className="flex items-center justify-between py-8 border-t border-white/10 mt-2" style={{ transform: 'translateZ(90px)' }}>
          <button
            onClick={() => setHourOffset(prev => prev - 1)}
            className="w-16 h-16 rounded-[2rem] flex items-center justify-center text-white bg-white/5 border border-white/10 hover:bg-white/20 active:scale-90 transition-all shadow-xl"
          >
            <i className="fa-solid fa-chevron-left text-2xl"></i>
          </button>

          <div className="relative">
            <div className={`absolute inset-0 bg-white/40 rounded-full blur-[40px] transition-all duration-700 ${isPlaying ? 'opacity-100 scale-125' : 'opacity-0 scale-50'}`} />
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`relative w-28 h-28 rounded-full flex items-center justify-center bg-gradient-to-br ${currentTheme.orb} shadow-[0_30px_60px_rgba(0,0,0,0.4)] active:scale-95 transition-all z-20 group`}
            >
              <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'} text-4xl ${currentTheme.text} ${isPlaying ? '' : 'ml-2'} group-hover:scale-110 transition-transform`}></i>
              {isPlaying && (
                <div className="absolute inset-0 animate-ping rounded-full bg-white/40 pointer-events-none opacity-50" />
              )}
            </button>
          </div>

          <button
            onClick={() => setHourOffset(prev => prev + 1)}
            className="w-16 h-16 rounded-[2rem] flex items-center justify-center text-white bg-white/5 border border-white/10 hover:bg-white/20 active:scale-90 transition-all shadow-xl"
          >
            <i className="fa-solid fa-chevron-right text-2xl"></i>
          </button>
        </div>

      </div>

      {/* PAGER INDICATORS */}
      <div className="mt-10 flex gap-4 pb-8 z-20">
        {[-2, -1, 0, 1, 2].map(i => (
          <div
            key={i}
            className={`h-2.5 rounded-full transition-all duration-700 ease-out cursor-pointer ${hourOffset === i ? 'w-16 bg-white shadow-[0_0_20px_white]' : 'w-2.5 bg-white/20 hover:bg-white/40'
              }`}
            onClick={() => setHourOffset(i)}
          />
        ))}
      </div>

      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
    </div>
  );
};

export default App;