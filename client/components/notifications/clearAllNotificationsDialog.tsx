"use client";

import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ClearAllNotificationsDialogProps {
  open: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export default function ClearAllNotificationsDialog({
  open,
  isPending,
  onOpenChange,
  onConfirm,
}: ClearAllNotificationsDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isPending) onOpenChange(nextOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Clear all notifications?</DialogTitle>
          <DialogDescription>
            This will permanently remove all of your notifications. This action
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={isPending}
            className="cursor-pointer"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isPending}
            className="cursor-pointer"
            onClick={onConfirm}
          >
            {isPending && <LoaderCircle className="size-4 animate-spin" />}
            Clear all
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
