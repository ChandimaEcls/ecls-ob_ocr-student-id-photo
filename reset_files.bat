@echo off
xcopy /Y /I "original\*" "input\"
del /Q "output\*"
del /Q "manual_review\*"
echo Done!