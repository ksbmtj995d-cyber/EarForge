from gi.repository import GLib
import dbus, dbus.service, dbus.mainloop.glib, json, os
from pathlib import Path
dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
directory=Path(os.environ['RUNNER_TEMP'])
class Notifications(dbus.service.Object):
 def __init__(self):
  self.owner=dbus.service.BusName('org.freedesktop.Notifications',bus=dbus.SessionBus())
  super().__init__(self.owner,'/org/freedesktop/Notifications')
  self.ident=0
 @dbus.service.method('org.freedesktop.Notifications',in_signature='',out_signature='ssss')
 def GetServerInformation(self):return ('EarForge QA','Qualification','1.0','1.2')
 @dbus.service.method('org.freedesktop.Notifications',in_signature='',out_signature='as')
 def GetCapabilities(self):return ['actions','body','body-markup']
 @dbus.service.method('org.freedesktop.Notifications',in_signature='susssasa{sv}i',out_signature='u')
 def Notify(self,app,replaces,icon,title,body,actions,hints,timeout):
  self.ident+=1
  if 'EarForge' in str(title):
   self.earforge=self.ident
   (directory/'notifications-os.json').write_text(json.dumps(dict(app=str(app),title=str(title),actions=list(map(str,actions)),id=self.ident)))
  return self.ident
 @dbus.service.method('org.freedesktop.Notifications',in_signature='u',out_signature='')
 def CloseNotification(self,ident):self.NotificationClosed(ident,3)
 @dbus.service.signal('org.freedesktop.Notifications',signature='uu')
 def NotificationClosed(self,ident,reason):pass
 @dbus.service.signal('org.freedesktop.Notifications',signature='us')
 def ActionInvoked(self,ident,action):pass
 def check(self):
  f=directory/'action-notification'
  if f.exists() and hasattr(self,'earforge'):
   action=f.read_text();f.unlink();self.ActionInvoked(self.earforge,action)
  return True
daemon=Notifications();GLib.timeout_add(50,daemon.check);GLib.MainLoop().run()
