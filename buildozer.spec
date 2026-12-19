
[app]

title = TIGER

package.name = tiger

package.domain = org.tigerai

source.dir = .

source.include_exts = py,png,jpg,kv,atlas

version = 0.1.0

requirements = python3,kivy==2.3.0,certifi

orientation = portrait

fullscreen = 0

android.permissions = INTERNET,CAMERA,RECORD_AUDIO

android.api = 33

android.minapi = 23

android.ndk = 25b

android.archs = arm64-v8a

android.accept_sdk_license = True

android.private_storage = True

android.allow_backup = False

[buildozer]

log_level = 2

warn_on_root = 1
