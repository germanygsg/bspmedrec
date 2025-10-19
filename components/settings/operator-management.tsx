"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Plus, Edit, Trash2, User, Stethoscope, Power, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Operator = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  specialization: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export function OperatorManagement() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState<Operator | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    specialization: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [actionOperator, setActionOperator] = useState<Operator | null>(null);
  const [actionType, setActionType] = useState<'deactivate' | 'reactivate' | 'delete'>('deactivate');

  useEffect(() => {
    fetchOperators();
  }, []);

  const fetchOperators = async () => {
    try {
      const { getAllOperators } = await import("@/app/actions/operators");
      const result = await getAllOperators();
      if (result.success) {
        setOperators(result.data);
      } else {
        toast.error(result.error || "Failed to load operators");
      }
    } catch (error) {
      console.error("Error fetching operators:", error);
      toast.error("Failed to load operators");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      specialization: "",
    });
    setEditingOperator(null);
  };

  const handleEdit = (operator: Operator) => {
    setEditingOperator(operator);
    setFormData({
      name: operator.name,
      specialization: operator.specialization || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingOperator) {
        const { updateOperator } = await import("@/app/actions/operators");
        const result = await updateOperator(editingOperator.id, formData);

        if (result.success) {
          toast.success("Operator updated successfully");
          setDialogOpen(false);
          resetForm();
          fetchOperators();
        } else {
          toast.error(result.error || "Failed to update operator");
        }
      } else {
        const { createOperator } = await import("@/app/actions/operators");
        const result = await createOperator(formData);

        if (result.success) {
          toast.success("Operator created successfully");
          setDialogOpen(false);
          resetForm();
          fetchOperators();
        } else {
          toast.error(result.error || "Failed to create operator");
        }
      }
    } catch (error) {
      console.error("Error saving operator:", error);
      toast.error("Failed to save operator");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { deleteOperator } = await import("@/app/actions/operators");
      const result = await deleteOperator(id);

      if (result.success) {
        toast.success("Operator deactivated successfully");
        fetchOperators();
      } else {
        toast.error(result.error || "Failed to deactivate operator");
      }
    } catch (error) {
      console.error("Error deactivating operator:", error);
      toast.error("Failed to deactivate operator");
    }
  };

  const handleReactivate = async (id: string) => {
    try {
      const { reactivateOperator } = await import("@/app/actions/operators");
      const result = await reactivateOperator(id);

      if (result.success) {
        toast.success("Operator reactivated successfully");
        fetchOperators();
      } else {
        toast.error(result.error || "Failed to reactivate operator");
      }
    } catch (error) {
      console.error("Error reactivating operator:", error);
      toast.error("Failed to reactivate operator");
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      const { permanentlyDeleteOperator } = await import("@/app/actions/operators");
      const result = await permanentlyDeleteOperator(id);

      if (result.success) {
        toast.success("Operator deleted permanently");
        fetchOperators();
      } else {
        toast.error(result.error || "Failed to delete operator");
      }
    } catch (error) {
      console.error("Error deleting operator:", error);
      toast.error("Failed to delete operator");
    }
  };

  const openStatusDialog = (operator: Operator, type: 'deactivate' | 'reactivate') => {
    setActionOperator(operator);
    setActionType(type);
    setStatusDialogOpen(true);
  };

  const openDeleteDialog = (operator: Operator) => {
    setActionOperator(operator);
    setActionType('delete');
    setDeleteDialogOpen(true);
  };

  const handleStatusAction = async () => {
    if (!actionOperator) return;

    if (actionType === 'deactivate') {
      await handleDelete(actionOperator.id);
    } else if (actionType === 'reactivate') {
      await handleReactivate(actionOperator.id);
    }

    setStatusDialogOpen(false);
    setActionOperator(null);
  };

  const handleDeleteAction = async () => {
    if (!actionOperator) return;

    await handlePermanentDelete(actionOperator.id);
    setDeleteDialogOpen(false);
    setActionOperator(null);
  };

  
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Operator Management</CardTitle>
          <CardDescription>
            Manage operators who can be assigned to appointments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading operators...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Operator Management</CardTitle>
            <CardDescription>
              Manage operators who can be assigned to appointments
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Operator
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingOperator ? "Edit Operator" : "Add New Operator"}
                </DialogTitle>
                <DialogDescription>
                  {editingOperator
                    ? "Update the operator information below."
                    : "Fill in the information to add a new operator."}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name *
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="col-span-3"
                      required
                      placeholder="Enter operator name"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="specialization" className="text-right">
                      Role *
                    </Label>
                    <Input
                      id="specialization"
                      value={formData.specialization}
                      onChange={(e) =>
                        setFormData({ ...formData, specialization: e.target.value })
                      }
                      className="col-span-3"
                      placeholder="e.g., Physiotherapist, Doctor, Nurse"
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting
                      ? "Saving..."
                      : editingOperator
                      ? "Update Operator"
                      : "Create Operator"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {operators.length === 0 ? (
          <div className="text-center py-8">
            <User className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-2 text-sm font-semibold text-muted-foreground">
              No operators
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Get started by adding your first operator.
            </p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {operators.map((operator) => (
                  <TableRow key={operator.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {operator.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {operator.specialization ? (
                        <div className="flex items-center gap-2">
                          <Stethoscope className="h-4 w-4" />
                          <span>{operator.specialization}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {operator.isActive ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Inactive
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(operator)}
                        >
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Edit operator</span>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">More actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {operator.isActive ? (
                              <DropdownMenuItem onClick={() => openStatusDialog(operator, 'deactivate')}>
                                <Power className="mr-2 h-4 w-4" />
                                Deactivate
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => openStatusDialog(operator, 'reactivate')}>
                                <Power className="mr-2 h-4 w-4" />
                                Reactivate
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => openDeleteDialog(operator)}>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Permanently
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Status Change Dialog */}
      <AlertDialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionType === 'deactivate' ? 'Deactivate Operator' : 'Reactivate Operator'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {actionType} {actionOperator?.name}?
              {actionType === 'deactivate'
                ? ' This will make them unavailable for future appointments but won&apos;t affect existing appointments.'
                : ' This will make them available for future appointments.'
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStatusAction}>
              {actionType === 'deactivate' ? 'Deactivate' : 'Reactivate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permanent Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Operator Permanently</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {actionOperator?.name}?
              This action cannot be undone and will remove all operator data from the system.
              {actionOperator?.isActive ? " This will also deactivate the operator first." : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAction}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}