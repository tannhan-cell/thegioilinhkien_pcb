import React from "react";
import { Dialog } from "../ui/Dialog";
import { OrderLookupForm } from "../shop/OrderLookupForm";
export const OrderLookupModal: React.FC<{
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
}> = ({ isOpen, initialQuery, onClose }) =>
  isOpen ? (
    <Dialog title="Tra cứu tiến độ đơn hàng" onClose={onClose}>
      <div className="p-6">
        <OrderLookupForm initialCode={initialQuery} />
      </div>
    </Dialog>
  ) : null;
