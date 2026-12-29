import { SidebarProvider } from "@/components/layout/SidebarContext";
import Advisor from "@/components/advisor/Advisor";
import { LiquidLensInstaller } from "@/app/LiquidLensInstaller";

// The signed-in app layout already installs the shared pointer tracker.
export default function AdvisorDemo() {
  return (
    <SidebarProvider>
      <LiquidLensInstaller />
      <Advisor />
    </SidebarProvider>
  );
}
