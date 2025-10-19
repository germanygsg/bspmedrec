"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Trash2, Moon, Sun, Laptop, LogOut, User, Mail, Download, Upload, Database, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { wipeAllData } from "@/app/actions/settings";
import { exportDatabase, importDatabase } from "@/app/actions/database";
import { useSession, signOut } from "@/lib/auth-client";
import { OperatorManagement } from "@/components/settings/operator-management";
import { OperatorReports } from "@/components/settings/operator-reports";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session, isPending } = useSession();
  const [mounted, setMounted] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleWipeData = async () => {
    if (confirmText !== "DELETE ALL DATA") {
      toast.error("Please type the confirmation text correctly");
      return;
    }

    setIsDeleting(true);
    try {
      const result = await wipeAllData();
      if (result.success) {
        toast.success("All data has been wiped successfully");
        setDialogOpen(false);
        setConfirmText("");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to wipe data");
      }
    } catch {
      toast.error("An error occurred while wiping data");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      toast.success("Logged out successfully");
      router.push("/login");
    } catch (error) {
      toast.error("Failed to log out");
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
      setLogoutDialogOpen(false);
    }
  };

  const handleExportDatabase = async () => {
    setIsExporting(true);
    try {
      const result = await exportDatabase();
      if (result.success && result.data) {
        // Create a blob and download the file
        const blob = new Blob([result.data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const timestamp = new Date().toISOString().split('T')[0];
        a.download = `medrec-database-backup-${timestamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast.success("Database exported successfully");
      } else {
        toast.error(result.error || "Failed to export database");
      }
    } catch (error) {
      console.error("Error exporting database:", error);
      toast.error("An error occurred while exporting database");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'application/json') {
        toast.error("Please select a JSON file");
        return;
      }
      setImportFile(file);

      // Read and preview the file content
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setImportPreview(content.substring(0, 500) + (content.length > 500 ? "..." : ""));
      };
      reader.readAsText(file);
    }
  };

  const handleImportDatabase = async () => {
    if (!importFile) {
      toast.error("Please select a file to import");
      return;
    }

    setIsImporting(true);
    try {
      // Read file content
      const fileContent = await importFile.text();

      // Call import function
      const result = await importDatabase(fileContent);
      if (result.success) {
        const counts = result.importedCounts;
        const summary = Object.entries(counts || {})
          .map(([table, count]) => `${table}: ${count}`)
          .join(", ");

        toast.success(`Database imported successfully! ${summary}`);
        setImportDialogOpen(false);
        setImportFile(null);
        setImportPreview("");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to import database");
      }
    } catch (error) {
      console.error("Error importing database:", error);
      toast.error("An error occurred while importing database");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="grid gap-4 max-w-4xl">
        {/* User Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Account Information
            </CardTitle>
            <CardDescription>
              View your account details and manage your session
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isPending ? (
              <div className="space-y-3">
                <div className="h-4 bg-muted animate-pulse rounded w-1/4"></div>
                <div className="h-4 bg-muted animate-pulse rounded w-1/3"></div>
                <div className="h-4 bg-muted animate-pulse rounded w-1/2"></div>
              </div>
            ) : session?.user ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Username
                    </Label>
                    <div className="p-2 bg-muted rounded-md">
                      <span className="text-sm">{session.user.name || "Not set"}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Email
                    </Label>
                    <div className="p-2 bg-muted rounded-md">
                      <span className="text-sm">{session.user.email}</span>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => {
                        // Set access token for additional security
                        sessionStorage.setItem('signup-access', 'granted');
                        router.push('/dashboard/settings/signup');
                      }}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create New User
                    </Button>
                    <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" className="w-full sm:w-auto">
                          <LogOut className="mr-2 h-4 w-4" />
                          Log Out
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure you want to log out?</AlertDialogTitle>
                          <AlertDialogDescription>
                            You will be redirected to the login page and will need to sign in again to access your account.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={isLoggingOut}>
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={(e) => {
                              e.preventDefault();
                              handleLogout();
                            }}
                            disabled={isLoggingOut}
                          >
                            {isLoggingOut ? "Logging out..." : "Log Out"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted-foreground">Unable to load user information</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Customize how the application looks on your device
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-3 block">Theme</Label>
                {!mounted ? (
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" disabled>
                      <Sun className="mr-2 h-4 w-4" />
                      Light
                    </Button>
                    <Button variant="outline" className="flex-1" disabled>
                      <Moon className="mr-2 h-4 w-4" />
                      Dark
                    </Button>
                    <Button variant="outline" className="flex-1" disabled>
                      <Laptop className="mr-2 h-4 w-4" />
                      System
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <Button
                      variant={theme === "light" ? "default" : "outline"}
                      className="flex-1"
                      onClick={() => setTheme("light")}
                    >
                      <Sun className="mr-2 h-4 w-4" />
                      Light
                    </Button>
                    <Button
                      variant={theme === "dark" ? "default" : "outline"}
                      className="flex-1"
                      onClick={() => setTheme("dark")}
                    >
                      <Moon className="mr-2 h-4 w-4" />
                      Dark
                    </Button>
                    <Button
                      variant={theme === "system" ? "default" : "outline"}
                      className="flex-1"
                      onClick={() => setTheme("system")}
                    >
                      <Laptop className="mr-2 h-4 w-4" />
                      System
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operator Management Card */}
        <OperatorManagement />

        {/* Operator Reports Card */}
        <OperatorReports />

        {/* Database Management Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Management
            </CardTitle>
            <CardDescription>
              Export and import your entire database for backup and restoration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              {/* Export Section */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Export Database</Label>
                <p className="text-sm text-muted-foreground">
                  Download a complete backup of all your data including patients, treatments, appointments, and invoices.
                </p>
                <Button
                  onClick={handleExportDatabase}
                  disabled={isExporting}
                  variant="outline"
                  className="w-full sm:w-auto"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {isExporting ? "Exporting..." : "Export Database"}
                </Button>
              </div>

              {/* Import Section */}
              <div className="space-y-2 border-t pt-4">
                <Label className="text-sm font-medium">Import Database</Label>
                <p className="text-sm text-muted-foreground">
                  Restore your database from a previously exported backup file. This will replace all current data.
                </p>
                <AlertDialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="w-full sm:w-auto">
                      <Upload className="mr-2 h-4 w-4" />
                      Import Database
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="max-w-2xl">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Import Database Backup</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action will replace all current data with the selected backup file. Make sure you have exported your current data before proceeding.
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="space-y-4 my-4">
                      <div>
                        <Label htmlFor="import-file" className="text-sm font-medium">
                          Select Backup File
                        </Label>
                        <Input
                          id="import-file"
                          type="file"
                          accept=".json"
                          onChange={handleImportFileSelect}
                          disabled={isImporting}
                          className="mt-2"
                        />
                      </div>

                      {importPreview && (
                        <div>
                          <Label className="text-sm font-medium">File Preview</Label>
                          <div className="mt-2 p-3 bg-muted rounded-md">
                            <pre className="text-xs font-mono whitespace-pre-wrap break-all">
                              {importPreview}
                            </pre>
                          </div>
                        </div>
                      )}

                      {importFile && (
                        <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-md border border-amber-200">
                          <strong>⚠️ Warning:</strong> This will permanently replace all current data with the backup file content. This action cannot be undone.
                        </div>
                      )}
                    </div>

                    <AlertDialogFooter>
                      <AlertDialogCancel
                        disabled={isImporting}
                        onClick={() => {
                          setImportFile(null);
                          setImportPreview("");
                        }}
                      >
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={(e) => {
                          e.preventDefault();
                          handleImportDatabase();
                        }}
                        disabled={isImporting || !importFile}
                        className="bg-amber-600 hover:bg-amber-700"
                      >
                        {isImporting ? "Importing..." : "Import Database"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Danger Zone
            </CardTitle>
            <CardDescription>
              Irreversible actions that affect all your data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <h3 className="font-semibold">Wipe All Data</h3>
                <p className="text-sm text-muted-foreground">
                  Permanently delete all patients, treatments, appointments, and
                  invoices. This action cannot be undone.
                </p>
              </div>
              <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="ml-4">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Wipe All Data
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-destructive">
                      Are you absolutely sure?
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div>
                        <p>This action cannot be undone. This will permanently delete:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                          <li>All patient records</li>
                          <li>All treatments</li>
                          <li>All appointments</li>
                          <li>All invoices</li>
                        </ul>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="my-4">
                    <Label htmlFor="confirm" className="text-sm font-medium">
                      Type{" "}
                      <span className="font-mono font-bold">
                        DELETE ALL DATA
                      </span>{" "}
                      to confirm
                    </Label>
                    <Input
                      id="confirm"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="DELETE ALL DATA"
                      className="mt-2"
                      disabled={isDeleting}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel
                      disabled={isDeleting}
                      onClick={() => setConfirmText("")}
                    >
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(e) => {
                        e.preventDefault();
                        handleWipeData();
                      }}
                      disabled={isDeleting || confirmText !== "DELETE ALL DATA"}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      {isDeleting ? "Deleting..." : "Delete All Data"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}