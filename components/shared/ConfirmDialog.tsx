"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";

export function ConfirmDialog() {
  const { confirmDialog, closeConfirm } = useAppStore();

  if (!confirmDialog) return null;

  return (
    <Dialog open={confirmDialog.open} onOpenChange={(open) => { if (!open) closeConfirm(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{confirmDialog.title}</DialogTitle>
          {confirmDialog.description && (
            <DialogDescription>{confirmDialog.description}</DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={closeConfirm}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={() => { confirmDialog.onConfirm(); closeConfirm(); }}
          >
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
