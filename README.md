# Huawei WMI controls<br>(GNOME extension)

### Control various Huawei and Honor laptops WMI functions, such as battery protection, Fn-lock, power unlock and keyboard backlight.

![Screenshot](./screenshot.png)

Relies on [aymanbagabas/Huawei-WMI](https://github.com/aymanbagabas/Huawei-WMI) kernel module along with [qu1x/huawei-wmi](https://github.com/qu1x/huawei-wmi) to use the WMI interface.

The controls are available in GNOME Quick Settings: Fn-Lock is a standalone tile and battery protection modes are available from the expandable battery mode tile. Either tile can be hidden from the extension preferences.

The extension preferences also provide a **Touchpad** page for the Honor
Magicbook Art touchpad settings exposed by
[honor-magicbook-art-touchpad-gestures](https://github.com/MadhiasM/honor-magicbook-art-touchpad-gestures):

- Sensitivity
- Vibration intensity (low, medium, or high)
- Press text and press picture
- Three-finger drag and mouse-like mode
- Edge brightness, volume, control center, and close/minimize
- Knuckle screenshot and screen recording

Install the `touchpadctl` utility from that project first. Choosing a value
requests administrator authorization through the desktop's `pkexec` dialog and
sends it to the touchpad. The firmware does not expose a readback interface, so
the extension can only display values it has successfully sent; it cannot
show settings changed elsewhere.
