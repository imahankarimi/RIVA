"use client";

import "../../../design-system/internal-motion.css";
import "../../../design-system/workspace-layout.css";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import {
  advisorPath,
  useCrossingCommit,
} from "@/components/advisor/Navigation";
import { MotionConfig } from "framer-motion";
import { PageTransition } from "@/components/motion/PageTransition";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { AuthGate } from "@/components/auth/AuthGate";
import { ProfileSetupModal } from "@/components/settings/ProfileSetupModal";
import { AddIncomeProvider } from "@/components/transactions/AddIncomeContext";
import { LiquidLensInstaller } from "@/app/LiquidLensInstaller";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  useCrossingCommit();
  const advisor = usePathname() === advisorPath;
  const previous = useRef(advisor);
  const returning = previous.current && !advisor;
  useLayoutEffect(() => {
    previous.current = advisor;
  }, [advisor]);
  return (
    <MotionConfig reducedMotion="user">
      <AuthGate>
        <LiquidLensInstaller />
        <SidebarProvider>
          <AddIncomeProvider>
            {advisor ? (
              children
            ) : (
              <>
                <div
                  data-advisor-return={
                    returning &&
                    typeof document !== "undefined" &&
                    !document.documentElement.dataset.rivaCrossing
                      ? ""
                      : undefined
                  }
                  className="riva-internal flex h-screen overflow-hidden bg-paper"
                >
                  <Sidebar />
                  <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    {/*
                Bottom padding clears the FLOATING navigation bar rather than a
                static one. The bar is ~64px tall and floats
                `max(env(safe-area-inset-bottom), 12px)` above the bottom edge,
                so 80px + the safe area guarantees the last row of a list is
                never hidden behind it. Desktop (`lg`) has a sidebar, not a bar,
                so it needs no padding.
              */}
                    <PageTransition className="flex min-w-0 flex-1 flex-col overflow-y-auto pb-[calc(env(safe-area-inset-bottom)+80px)] lg:pb-0">
                      {children}
                    </PageTransition>
                  </div>
                  <MobileNav />
                  <MobileNavDrawer />
                </div>
                <ProfileSetupModal />
              </>
            )}
          </AddIncomeProvider>
        </SidebarProvider>
      </AuthGate>
    </MotionConfig>
  );
}
