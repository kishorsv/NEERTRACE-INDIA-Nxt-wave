import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Check, ExternalLink, AlertTriangle, ShieldCheck, Wrench } from 'lucide-react';
import { Notification } from '@neertrace/shared';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

export const NotificationDrawer: React.FC = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Initial mock / fetch notifications
    if (user) {
      const initial: Notification[] = [
        {
          id: 'notif-1',
          userId: user.id,
          title: 'System Freshness Sync',
          message: 'All 10 Mysuru pilot water telemetry feeds refreshed.',
          type: 'INFO',
          isRead: false,
          createdAt: new Date().toISOString()
        },
        {
          id: 'notif-2',
          userId: user.id,
          title: 'Restoration Proof Triggered',
          message: 'Bannimantap Standpost repair requires 2 field confirmations.',
          type: 'RESTORATION',
          linkUrl: '/governance',
          isRead: false,
          createdAt: new Date(Date.now() - 3600000).toISOString()
        }
      ];
      setNotifications(initial);
      setUnreadCount(initial.filter(n => !n.isRead).length);
    }

    // Connect WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let ws: WebSocket;

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'NOTIFICATION' && data.payload) {
            setNotifications(prev => [data.payload, ...prev]);
            setUnreadCount(prev => prev + 1);
          } else if (data.type === 'RESTORATION_CONFIRMED') {
            const notif: Notification = {
              id: `notif-${Date.now()}`,
              userId: user?.id || 'all',
              title: 'Water Point Restored!',
              message: `${data.payload.waterPointName} has been verified restored to operational service.`,
              type: 'INFO',
              isRead: false,
              createdAt: new Date().toISOString()
            };
            setNotifications(prev => [notif, ...prev]);
            setUnreadCount(prev => prev + 1);
          }
        } catch (e) {
          console.warn('[WS] Error parsing message:', e);
        }
      };
    } catch (e) {
      console.warn('[WS] Connection failed:', e);
    }

    return () => {
      if (ws) ws.close();
    };
  }, [user]);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'ALERT':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'RESTORATION':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case 'ASSIGNMENT':
        return <Wrench className="w-4 h-4 text-sky-400" />;
      default:
        return <Bell className="w-4 h-4 text-aqua-400" />;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl bg-navy-800/80 hover:bg-navy-700 text-slate-300 hover:text-white border border-navy-700 transition"
        title="Live Intelligence Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-lg animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: CINEMATIC_EASE }}
              className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#071A2B]/95 backdrop-blur-xl border border-[#00D6C9]/25 shadow-2xl z-50 overflow-hidden"
            >
            <div className="flex items-center justify-between p-4 border-b border-navy-800 bg-navy-950/60">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-aqua-400" />
                <h3 className="font-semibold text-sm text-white">Live Intelligence Stream</h3>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[11px] text-aqua-400 hover:text-aqua-300 flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Mark all read
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg hover:bg-navy-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-navy-800/60">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No notifications yet. Real-time updates will stream here.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3.5 hover:bg-navy-800/50 transition flex items-start gap-3 ${
                      !notif.isRead ? 'bg-navy-800/30' : ''
                    }`}
                  >
                    <div className="mt-0.5 p-1.5 rounded-lg bg-navy-950 border border-navy-700">
                      {getIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white truncate">
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                          {new Date(notif.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {notif.message}
                      </p>
                      {notif.linkUrl && (
                        <Link
                          to={notif.linkUrl}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] text-aqua-400 hover:text-aqua-300 font-medium mt-1.5"
                        >
                          View Details <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
