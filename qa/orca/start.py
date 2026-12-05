import os,runpy
from pathlib import Path
from orca import orca_platform
prefix=Path(os.environ['SRPREFIX'])
orca_platform.prefix=str(prefix)
orca_platform.datadir=str(prefix/'share')
orca_platform.tablesdir=str(prefix/'share/liblouis/tables')
# Localize the unpacked installation and expose its existing debug file line by line.
import gettext,builtins
from orca import orca_i18n
orca_i18n.localedir=str(prefix/'share/locale')
gettext.bindtextdomain('orca',orca_i18n.localedir)
real_open=builtins.open
def open_file(file,*args,**kwargs):
    if str(file).endswith('/orca-debug.log') and args==('w',):
        kwargs['buffering']=1
    return real_open(file,*args,**kwargs)
builtins.open=open_file
runpy.run_path(str(prefix/'bin/orca'),run_name='__main__')
