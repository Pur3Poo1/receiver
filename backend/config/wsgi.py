
import os
import sys


from django.core.wsgi import get_wsgi_application

'''sys.path.append ('/var/www/us0_receiver2/backend/config')'''

os.environ["DJANGO_SETTINGS_MODULE"] =  "config.settings"


application = get_wsgi_application()



