"""mysite URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/1.10/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  url(r'^$', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  url(r'^$', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.conf.urls import url, include
    2. Add a URL to urlpatterns:  url(r'^blog/', include('blog.urls'))
"""
from django.conf.urls import url
from django.contrib import admin
from django.http import Http404
from apps import views
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse

urlpatterns = [
    url('^decrypt_us0_stream/$', views.decryptHeaderAndPassportsUs0),
    url('^stop_checking_thread/$', views.stopCheckingThread),
    url('^start_launch/$', views.startLaunch),
    url('^restart_launch/$', views.restartLaunch),
    url('^choosing_seans_files/$', views.choosingSeansFiles),
    url('^$', views.startPage),
    url('^favicon.ico', lambda x: HttpResponse(status=204)),

] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
