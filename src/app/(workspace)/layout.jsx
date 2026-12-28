import WorkspaceShell from "@/components/navigation/WorkspaceShell";

/**
 * Shared workspace layout that keeps the header and sidebar persistent
 * across all module routes without remounting on navigation.
 */
export default function WorkspaceLayout({ children }) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
