import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { 
  Search, 
  Download, 
  Eye, 
  CheckCircle,
  CalendarIcon,
  FileDown
} from "lucide-react";

interface CdlSubmission {
  id: string;
  bookingId: string;
  customerName: string;
  customerPhone: string;
  selectedThemeId: string | null;
  selectedThemePrice: number;
  themePointsUsed: number;
  selectedCakes: string | null;
  cakesSubtotal: number;
  cakePointsUsed: number;
  selectedDecorations: string | null;
  decorationsSubtotal: number;
  decorationPointsUsed: number;
  customRequests: string | null;
  customImages: string | null;
  totalPointsUsed: number;
  subtotalAmount: number;
  couponDiscount: number;
  finalAmountToPay: number;
  paymentStatus: "pending" | "completed" | "failed" | "free";
  paymentId: string | null;
  paymentMethod: string | null;
  paymentCompletedAt: string | null;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
  booking?: {
    id: string;
    customerName: string;
    phoneNumber: string | null;
    bookingDate: string;
  };
  selectedTheme?: {
    id: string;
    name: string;
    price: number;
  };
}

export function CustomerOrdersTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<CdlSubmission | null>(null);
  const [confirmPaymentId, setConfirmPaymentId] = useState<string | null>(null);

  const { data: submissions = [], isLoading } = useQuery<CdlSubmission[]>({
    queryKey: ["/api/cdl/submissions"],
  });

  const markAsPaidMutation = useMutation({
    mutationFn: async (submissionId: string) => {
      const response = await apiRequest("PATCH", `/api/cdl/submissions/${submissionId}/payment`, {
        paymentStatus: "completed",
        paymentMethod: "cash",
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/submissions"] });
      toast({
        title: "Success",
        description: "Payment status updated to completed",
      });
      setConfirmPaymentId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment status",
        variant: "destructive",
      });
    },
  });

  const filteredSubmissions = useMemo(() => {
    let filtered = [...submissions];

    if (paymentStatusFilter !== "all") {
      filtered = filtered.filter((s) => s.paymentStatus === paymentStatusFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.bookingId.toLowerCase().includes(query) ||
          s.customerName.toLowerCase().includes(query) ||
          s.customerPhone.toLowerCase().includes(query)
      );
    }

    if (startDate) {
      filtered = filtered.filter((s) => {
        const submittedDate = new Date(s.submittedAt);
        return submittedDate >= startDate;
      });
    }

    if (endDate) {
      filtered = filtered.filter((s) => {
        const submittedDate = new Date(s.submittedAt);
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        return submittedDate <= endDateTime;
      });
    }

    return filtered.sort((a, b) => 
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [submissions, paymentStatusFilter, searchQuery, startDate, endDate]);

  const handleExportCSV = () => {
    const headers = [
      "Booking ID",
      "Customer Name",
      "Phone",
      "Booking Date",
      "Theme",
      "Theme Price",
      "Cakes Count",
      "Decorations Count",
      "Points Used",
      "Amount Paid",
      "Payment Status",
      "Submitted At",
    ];

    const rows = filteredSubmissions.map((s) => {
      const cakes = s.selectedCakes ? JSON.parse(s.selectedCakes) : [];
      const decorations = s.selectedDecorations ? JSON.parse(s.selectedDecorations) : [];
      
      return [
        s.bookingId,
        s.customerName,
        s.customerPhone,
        s.booking?.bookingDate || "N/A",
        s.selectedTheme?.name || "None",
        `₹${s.selectedThemePrice}`,
        cakes.length,
        decorations.length,
        `₹${s.totalPointsUsed}`,
        `₹${s.finalAmountToPay}`,
        s.paymentStatus,
        format(new Date(s.submittedAt), "yyyy-MM-dd HH:mm"),
      ];
    });

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cdl-orders-${format(new Date(), "yyyy-MM-dd")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Success",
      description: "CSV exported successfully",
    });
  };

  const handleViewDetails = (submission: CdlSubmission) => {
    setSelectedSubmission(submission);
    setDetailsModalOpen(true);
  };

  const getPaymentStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
      pending: { variant: "outline", className: "bg-yellow-500/20 text-yellow-600 border-yellow-600" },
      completed: { variant: "outline", className: "bg-green-500/20 text-green-600 border-green-600" },
      failed: { variant: "destructive", className: "" },
      free: { variant: "secondary", className: "" },
    };

    const config = variants[status] || variants.pending;

    return (
      <Badge variant={config.variant} className={config.className}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-rosae-dark-gray rounded-lg p-6 border border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="space-y-2">
            <Label className="text-gray-300">Payment Status</Label>
            <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
              <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="free">Free</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-gray-300">Start Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal bg-gray-800 border-gray-600 text-white hover:bg-gray-700"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-gray-800 border-gray-600">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  initialFocus
                  className="bg-gray-800 text-white"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label className="text-gray-300">End Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal bg-gray-800 border-gray-600 text-white hover:bg-gray-700"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-gray-800 border-gray-600">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  initialFocus
                  className="bg-gray-800 text-white"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label className="text-gray-300">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Booking ID, Name, Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-800 border-gray-600 text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-400">
            Showing {filteredSubmissions.length} of {submissions.length} orders
          </div>
          <Button
            onClick={handleExportCSV}
            variant="outline"
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="bg-rosae-dark-gray rounded-lg border border-gray-700 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Loading orders...</div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-8 text-center text-gray-400">No orders found</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700 hover:bg-gray-800/50">
                  <TableHead className="text-gray-300">Booking ID</TableHead>
                  <TableHead className="text-gray-300">Customer</TableHead>
                  <TableHead className="text-gray-300">Date</TableHead>
                  <TableHead className="text-gray-300">Theme</TableHead>
                  <TableHead className="text-gray-300 text-right">Cakes</TableHead>
                  <TableHead className="text-gray-300 text-right">Decor</TableHead>
                  <TableHead className="text-gray-300 text-right">Points Used</TableHead>
                  <TableHead className="text-gray-300 text-right">Amount</TableHead>
                  <TableHead className="text-gray-300">Status</TableHead>
                  <TableHead className="text-gray-300 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubmissions.map((submission) => {
                  const cakes = submission.selectedCakes ? JSON.parse(submission.selectedCakes) : [];
                  const decorations = submission.selectedDecorations ? JSON.parse(submission.selectedDecorations) : [];

                  return (
                    <TableRow key={submission.id} className="border-gray-700 hover:bg-gray-800/50">
                      <TableCell className="text-white font-mono text-sm">
                        {submission.bookingId.slice(0, 8)}...
                      </TableCell>
                      <TableCell className="text-white">
                        <div>
                          <div className="font-medium">{submission.customerName}</div>
                          <div className="text-sm text-gray-400">{submission.customerPhone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-white text-sm">
                        {format(new Date(submission.submittedAt), "MMM dd, yyyy")}
                      </TableCell>
                      <TableCell className="text-white">
                        <div>
                          <div className="font-medium">{submission.selectedTheme?.name || "None"}</div>
                          <div className="text-sm text-gray-400">₹{submission.selectedThemePrice}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-white text-right">{cakes.length}</TableCell>
                      <TableCell className="text-white text-right">{decorations.length}</TableCell>
                      <TableCell className="text-rosae-red text-right font-semibold">
                        ₹{submission.totalPointsUsed.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-white text-right font-semibold">
                        ₹{submission.finalAmountToPay.toFixed(2)}
                      </TableCell>
                      <TableCell>{getPaymentStatusBadge(submission.paymentStatus)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewDetails(submission)}
                            className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {submission.paymentStatus === "pending" && (
                            <Button
                              size="sm"
                              onClick={() => setConfirmPaymentId(submission.id)}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">Order Details</DialogTitle>
          </DialogHeader>

          {selectedSubmission && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-800 rounded-lg">
                <div>
                  <p className="text-sm text-gray-400">Customer Name</p>
                  <p className="font-semibold">{selectedSubmission.customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Phone Number</p>
                  <p className="font-semibold">{selectedSubmission.customerPhone}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Booking ID</p>
                  <p className="font-mono text-sm">{selectedSubmission.bookingId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Submitted At</p>
                  <p className="text-sm">{format(new Date(selectedSubmission.submittedAt), "PPP p")}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-rosae-red">Theme Selection</h3>
                <div className="p-4 bg-gray-800 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{selectedSubmission.selectedTheme?.name || "No theme selected"}</p>
                      <p className="text-sm text-gray-400">Price: ₹{selectedSubmission.selectedThemePrice}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-400">Points Used</p>
                      <p className="font-semibold text-rosae-red">₹{selectedSubmission.themePointsUsed}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-rosae-red">Cakes</h3>
                <div className="space-y-2">
                  {selectedSubmission.selectedCakes ? (
                    JSON.parse(selectedSubmission.selectedCakes).map((cake: any, idx: number) => (
                      <div key={idx} className="p-3 bg-gray-800 rounded-lg flex justify-between">
                        <div>
                          <p className="font-medium">{cake.name}</p>
                          <p className="text-sm text-gray-400">Qty: {cake.qty} × ₹{cake.price}</p>
                        </div>
                        <p className="font-semibold">₹{(cake.qty * cake.price).toFixed(2)}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 text-sm">No cakes selected</p>
                  )}
                  <div className="flex justify-between p-3 bg-gray-700 rounded-lg">
                    <p className="font-semibold">Cakes Subtotal</p>
                    <p className="font-semibold">₹{selectedSubmission.cakesSubtotal.toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between p-3 bg-gray-700 rounded-lg">
                    <p className="font-semibold text-rosae-red">Cake Points Used</p>
                    <p className="font-semibold text-rosae-red">₹{selectedSubmission.cakePointsUsed.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-rosae-red">Decorations</h3>
                <div className="space-y-2">
                  {selectedSubmission.selectedDecorations ? (
                    JSON.parse(selectedSubmission.selectedDecorations).map((decor: any, idx: number) => (
                      <div key={idx} className="p-3 bg-gray-800 rounded-lg flex justify-between">
                        <div>
                          <p className="font-medium">{decor.name}</p>
                          <p className="text-sm text-gray-400">Qty: {decor.qty} × ₹{decor.price}</p>
                        </div>
                        <p className="font-semibold">₹{(decor.qty * decor.price).toFixed(2)}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 text-sm">No decorations selected</p>
                  )}
                  <div className="flex justify-between p-3 bg-gray-700 rounded-lg">
                    <p className="font-semibold">Decorations Subtotal</p>
                    <p className="font-semibold">₹{selectedSubmission.decorationsSubtotal.toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between p-3 bg-gray-700 rounded-lg">
                    <p className="font-semibold text-rosae-red">Decoration Points Used</p>
                    <p className="font-semibold text-rosae-red">₹{selectedSubmission.decorationPointsUsed.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {selectedSubmission.customRequests && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-rosae-red">Custom Requests</h3>
                  <div className="p-4 bg-gray-800 rounded-lg">
                    <p className="text-sm whitespace-pre-wrap">{selectedSubmission.customRequests}</p>
                  </div>
                </div>
              )}

              <div className="p-4 bg-gray-800 rounded-lg border-2 border-rosae-red space-y-2">
                <div className="flex justify-between">
                  <p className="text-gray-300">Subtotal</p>
                  <p className="font-semibold">₹{selectedSubmission.subtotalAmount.toFixed(2)}</p>
                </div>
                <div className="flex justify-between">
                  <p className="text-gray-300">Total Points Used</p>
                  <p className="font-semibold text-rosae-red">-₹{selectedSubmission.totalPointsUsed.toFixed(2)}</p>
                </div>
                {selectedSubmission.couponDiscount > 0 && (
                  <div className="flex justify-between">
                    <p className="text-gray-300">Coupon Discount</p>
                    <p className="font-semibold text-green-500">-₹{selectedSubmission.couponDiscount.toFixed(2)}</p>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-600">
                  <p className="text-xl font-bold">Final Amount</p>
                  <p className="text-xl font-bold text-rosae-red">₹{selectedSubmission.finalAmountToPay.toFixed(2)}</p>
                </div>
              </div>

              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-400">Payment Status</p>
                    <div className="mt-1">{getPaymentStatusBadge(selectedSubmission.paymentStatus)}</div>
                  </div>
                  {selectedSubmission.paymentMethod && (
                    <div className="text-right">
                      <p className="text-sm text-gray-400">Payment Method</p>
                      <p className="font-semibold capitalize">{selectedSubmission.paymentMethod}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDetailsModalOpen(false)}
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Close
            </Button>
            <Button
              className="bg-rosae-red hover:bg-rosae-dark-red"
            >
              <FileDown className="mr-2 h-4 w-4" />
              Download Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmPaymentId !== null} onOpenChange={() => setConfirmPaymentId(null)}>
        <AlertDialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Confirm Payment</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-300">
              Are you sure you want to mark this order as paid? This action will update the payment status to completed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gray-600 text-gray-300 hover:bg-gray-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmPaymentId && markAsPaidMutation.mutate(confirmPaymentId)}
              className="bg-green-600 hover:bg-green-700"
            >
              Confirm Payment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
