
import React from 'react';
import { Notification } from '../types';

interface NotificationsProps {
  notifications: Notification[];
  isOpen: boolean;
  onClose: () => void;
}

const Notifications: React.FC<NotificationsProps> = ({ notifications, isOpen, onClose }) => {
  return (
    <div 
      className={`fixed top-0 right-0 h-full w-80 bg-red-950/95 backdrop-blur-2xl border-l border-red-500/20 transition-transform duration-500 ease-in-out z-50 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-lg font-bold text-white uppercase tracking-wider">Alerts</h3>
          <button onClick={onClose} className="text-red-500 hover:text-red-400">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto">
          {notifications.map((notif) => (
            <div key={notif.id} className="p-4 rounded-2xl bg-white/5 border border-red-500/10 flex gap-3">
              <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                notif.type === 'success' ? 'bg-green-500' : notif.type === 'alert' ? 'bg-red-500' : 'bg-blue-500'
              }`} />
              <div className="flex flex-col gap-1">
                <p className="text-sm text-red-50/90 leading-relaxed">{notif.message}</p>
                <span className="text-[10px] text-red-500/60 font-medium">
                  {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
          {notifications.length === 0 && (
            <div className="text-center py-10 opacity-40">
              <i className="fa-solid fa-bell-slash text-3xl mb-4 block"></i>
              <p className="text-sm">No new notifications</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
