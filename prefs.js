import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {
	ExtensionPreferences,
	gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const TOUCHPADCTL_PATHS = [
	'/usr/local/bin/touchpadctl',
	'/usr/bin/touchpadctl',
];

const TOUCHPAD_SETTINGS = [
	{ key: 'touchpad-sensitivity', command: 'sensitivity', title: 'Sensitivity', maximum: 1 },
	{ key: 'touchpad-vibration-intensity', command: 'vibration_intensity', title: 'Vibration intensity', maximum: 2 },
	{ key: 'touchpad-press-text', command: 'press_text', title: 'Press text', maximum: 1 },
	{ key: 'touchpad-press-picture', command: 'press_picture', title: 'Press picture', maximum: 1 },
	{ key: 'touchpad-three-finger-drag', command: 'three_finger_drag', title: 'Three-finger drag', maximum: 1 },
	{ key: 'touchpad-mouse-like-mode', command: 'mouse_like_mode', title: 'Mouse-like mode', maximum: 1 },
	{ key: 'touchpad-edge-brightness', command: 'edge_brightness', title: 'Edge brightness', maximum: 1 },
	{ key: 'touchpad-edge-volume', command: 'edge_volume', title: 'Edge volume', maximum: 1 },
	{ key: 'touchpad-edge-control-center', command: 'edge_control_center', title: 'Edge control center', maximum: 1 },
	{ key: 'touchpad-edge-close-or-minimize', command: 'edge_close_or_minimize', title: 'Edge close or minimize', maximum: 1 },
	{ key: 'touchpad-knuckle-screenshot', command: 'knuckle_screenshot', title: 'Knuckle screenshot', maximum: 1 },
	{ key: 'touchpad-knuckle-screen-record', command: 'knuckle_screen_record', title: 'Knuckle screen recording', maximum: 1 },
];

export default class HuaweiWmiPreferences extends ExtensionPreferences {
	fillPreferencesWindow(window) {
		let settings = this.getSettings();
		let quickSettingsPage = new Adw.PreferencesPage({
			title: _('Quick Settings'),
			icon_name: 'preferences-system-symbolic',
		});
		let quickSettingsGroup = new Adw.PreferencesGroup({
			title: _('Huawei WMI controls'),
			description: _('Choose which controls are available in Quick Settings.'),
		});

		let fnLock = new Adw.SwitchRow({ title: _('Fn-Lock tile') });
		let batteryMode = new Adw.SwitchRow({ title: _('Battery mode tile') });

		if (settings.settings_schema.has_key('show-fn-lock-tile'))
			settings.bind('show-fn-lock-tile', fnLock, 'active', 0);
		if (settings.settings_schema.has_key('show-battery-mode-tile'))
			settings.bind('show-battery-mode-tile', batteryMode, 'active', 0);

		quickSettingsGroup.add(fnLock);
		quickSettingsGroup.add(batteryMode);
		quickSettingsPage.add(quickSettingsGroup);
		window.add(quickSettingsPage);

		let touchpadPage = new Adw.PreferencesPage({
			title: _('Touchpad'),
			icon_name: 'input-touchpad-symbolic',
		});
		let touchpadGroup = new Adw.PreferencesGroup({
			title: _('Touchpad firmware settings'),
			description: _('Choose a value to send it to the touchpad. The firmware does not report current values; "Untracked" means this extension has not recorded a successful change. Clearing a value does not change the touchpad.'),
		});
		let statusRow = new Adw.ActionRow({
			title: _('Status'),
			subtitle: _('Ready'),
		});
		let rows = [];

		for (let setting of TOUCHPAD_SETTINGS) {
			let row = new Adw.ComboRow({
				title: _(setting.title),
				model: Gtk.StringList.new(setting.maximum === 1
					? [_('Untracked'), _('Off'), _('On')]
					: [_('Untracked'), _('Low'), _('Medium'), _('High')]),
			});
			let currentValue = settings.get_int(setting.key);
			row.selected = currentValue >= -1 && currentValue <= setting.maximum
				? currentValue + 1
				: 0;
			row.connect('notify::selected', () => {
				let value = row.selected - 1;
				if (value === settings.get_int(setting.key))
					return;

				if (value < 0) {
					settings.set_int(setting.key, -1);
					statusRow.subtitle = _('Saved value cleared; the touchpad was not changed.');
					return;
				}

				this._applyTouchpadSetting(settings, setting, value, row, rows, statusRow);
			});
			rows.push(row);
			touchpadGroup.add(row);
		}

		touchpadGroup.add(statusRow);
		touchpadPage.add(touchpadGroup);
		window.add(touchpadPage);
	}

	_applyTouchpadSetting(settings, setting, value, row, rows, statusRow) {
		let previousValue = settings.get_int(setting.key);
		let pkexec = GLib.file_test('/usr/bin/pkexec', GLib.FileTest.IS_EXECUTABLE)
			? '/usr/bin/pkexec'
			: null;
		let touchpadctl = TOUCHPADCTL_PATHS.find(path =>
			GLib.file_test(path, GLib.FileTest.IS_EXECUTABLE));

		if (!pkexec || !touchpadctl) {
			row.selected = previousValue + 1;
			statusRow.subtitle = !touchpadctl
				? _('touchpadctl was not found. Install the touchpad gesture package first.')
				: _('pkexec was not found; administrator authorization is unavailable.');
			return;
		}

		rows.forEach(control => control.sensitive = false);
		statusRow.subtitle = _('Waiting for administrator authorization...');

		try {
			let process = Gio.Subprocess.new([
				pkexec,
				touchpadctl,
				'set',
				setting.command,
				String(value),
			], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);

			process.communicate_utf8_async(null, null, (subprocess, result) => {
				try {
					let [, stderr] = subprocess.communicate_utf8_finish(result);
					if (!subprocess.get_successful())
						throw new Error(stderr.trim() || _('Authorization was cancelled or the command failed.'));

					settings.set_int(setting.key, value);
					statusRow.subtitle = _('Setting applied successfully.');
				} catch (error) {
					row.selected = previousValue + 1;
					statusRow.subtitle = `${_('Could not apply touchpad setting')}: ${error.message}`;
				} finally {
					rows.forEach(control => control.sensitive = true);
				}
			});
		} catch (error) {
			row.selected = previousValue + 1;
			rows.forEach(control => control.sensitive = true);
			statusRow.subtitle = `${_('Could not start touchpadctl')}: ${error.message}`;
		}
	}
}
