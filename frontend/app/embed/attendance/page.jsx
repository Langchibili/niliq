import AttendanceBrowser from "../../../components/attendance-browser";
import WebviewSessionGate from "../../../components/webview-session-gate";

export default function EmbeddedAttendancePage() {
  return (
    <WebviewSessionGate>
      <AttendanceBrowser />
    </WebviewSessionGate>
  );
}
