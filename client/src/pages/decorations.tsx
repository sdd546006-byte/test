import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
<<<<<<< HEAD
import { Plus, Edit, Trash2, Search, Download, Eye, CheckCircle, XCircle, Image as ImageIcon, ShoppingCart, IndianRupee, Sparkles } from "lucide-react";
=======
import { Plus, Edit, Trash2, Search, Download, Eye, CheckCircle, XCircle, Image as ImageIcon } from "lucide-react";
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283

export default function DecorationsManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("customer-orders");
  
  // Customer Orders states
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [showSubmissionDetail, setShowSubmissionDetail] = useState(false);

  // Themes states
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [editingTheme, setEditingTheme] = useState<any>(null);

  // Cakes states
  const [showCakeModal, setShowCakeModal] = useState(false);
  const [editingCake, setEditingCake] = useState<any>(null);

  // Decorations states
  const [showDecorationModal, setShowDecorationModal] = useState(false);
  const [editingDecoration, setEditingDecoration] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  // ==================================
  // TAB 1: CUSTOMER ORDERS
  // ==================================
  const { data: submissions, isLoading: submissionsLoading } = useQuery({
    queryKey: ["/api/cdl/submissions", paymentStatusFilter],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/cdl/submissions`);
      return await response.json();
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PATCH", `/api/cdl/submissions/${id}/payment`, {
        paymentStatus: status,
        paymentMethod: "cash",
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/submissions"] });
      toast({ title: "Success", description: "Payment status updated" });
    },
  });

  const filteredSubmissions = (submissions || []).filter((sub: any) => {
    if (paymentStatusFilter !== "all" && sub.paymentStatus !== paymentStatusFilter) return false;
<<<<<<< HEAD
    if (searchFilter && !sub.customerName?.toLowerCase().includes(searchFilter.toLowerCase()) &&
        !sub.customerPhone?.includes(searchFilter)) return false;
=======
    if (searchFilter && !sub.customerName.toLowerCase().includes(searchFilter.toLowerCase()) && 
        !sub.customerPhone.includes(searchFilter)) return false;
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
    return true;
  });

  // ==================================
  // TAB 2: THEMES
  // ==================================
  const { data: themes, isLoading: themesLoading } = useQuery({
    queryKey: ["/api/cdl/themes"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/themes");
      return await response.json();
    },
  });

  const createThemeMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/themes", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      setShowThemeModal(false);
      setEditingTheme(null);
      toast({ title: "Success", description: "Theme created successfully" });
    },
  });

  const updateThemeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/themes/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      setShowThemeModal(false);
      setEditingTheme(null);
      toast({ title: "Success", description: "Theme updated successfully" });
    },
  });

  const deleteThemeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/themes/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      toast({ title: "Success", description: "Theme deactivated" });
    },
  });

  // ==================================
  // TAB 3: CAKES
  // ==================================
  const { data: cakes, isLoading: cakesLoading } = useQuery({
    queryKey: ["/api/cdl/cakes"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/cakes");
      return await response.json();
    },
  });

  const createCakeMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/cakes", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      setShowCakeModal(false);
      setEditingCake(null);
      toast({ title: "Success", description: "Cake created successfully" });
    },
  });

  const updateCakeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/cakes/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      setShowCakeModal(false);
      setEditingCake(null);
      toast({ title: "Success", description: "Cake updated successfully" });
    },
  });

  const deleteCakeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/cakes/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      toast({ title: "Success", description: "Cake deactivated" });
    },
  });

  // ==================================
  // TAB 4: DECORATIONS
  // ==================================
  const { data: decorations, isLoading: decorationsLoading } = useQuery({
    queryKey: ["/api/cdl/decorations"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/decorations");
      return await response.json();
    },
  });

  const createDecorationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/decorations", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      setShowDecorationModal(false);
      setEditingDecoration(null);
      toast({ title: "Success", description: "Decoration created successfully" });
    },
  });

  const updateDecorationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/decorations/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      setShowDecorationModal(false);
      setEditingDecoration(null);
      toast({ title: "Success", description: "Decoration updated successfully" });
    },
  });

  const deleteDecorationMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/decorations/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      toast({ title: "Success", description: "Decoration deactivated" });
    },
  });

  const filteredDecorations = (decorations || []).filter((deco: any) => {
    if (categoryFilter !== "all" && deco.category !== categoryFilter) return false;
    return true;
  });

  return (
    <Layout>
      <div className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 min-h-screen">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Decorations Management</h1>
          <p className="text-gray-600 text-lg">Manage customer orders, themes, cakes, and decorations</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-white border border-gray-200 mb-6 shadow-md rounded-xl p-1">
            <TabsTrigger 
              value="customer-orders"
              className="data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium"
            >
              Customer Orders
            </TabsTrigger>
            <TabsTrigger 
              value="themes"
              className="data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium"
            >
              Themes
            </TabsTrigger>
            <TabsTrigger 
              value="cakes"
              className="data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium"
            >
              Cakes
            </TabsTrigger>
            <TabsTrigger 
              value="decorations"
              className="data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium"
            >
              Decorations
            </TabsTrigger>
          </TabsList>

          {/* ==================== TAB 1: CUSTOMER ORDERS ==================== */}
          <TabsContent value="customer-orders">
            <Card className="bg-white border-gray-200 shadow-xl rounded-xl">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <CardTitle className="text-gray-900 text-xl font-bold">Customer Orders</CardTitle>
                    <p className="text-gray-600 mt-1">Track and manage CDL submissions</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                      <SelectTrigger className="w-full sm:w-[180px] bg-white border-2 border-gray-200 text-gray-900 focus:border-purple-500 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="free">Free</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                      <Input
                        placeholder="Search customer..."
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        className="pl-10 bg-white border-2 border-gray-200 text-gray-900 focus:border-purple-500 rounded-lg w-full sm:w-64"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {submissionsLoading ? (
                  <div className="text-center text-gray-500 py-12">
                    <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4" />
                    <p>Loading orders...</p>
                  </div>
                ) : filteredSubmissions.length === 0 ? (
                  <div className="text-center text-gray-500 py-12">
                    <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-lg font-medium">No orders found</p>
                    <p className="text-sm">Orders will appear here once customers submit their CDL selections.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b-2 border-gray-100 text-left text-gray-700 font-semibold">
                          <th className="pb-4 text-sm uppercase tracking-wider">Booking ID</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Customer</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Date</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Theme</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Cakes</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Decorations</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Points Used</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Amount</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Status</th>
                          <th className="pb-4 text-sm uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
<<<<<<< HEAD
                        {filteredSubmissions.map((sub: any) => {
                          let cakesCount = 0;
                          let decorationsCount = 0;

                          try {
                            cakesCount = sub.selectedCakes ? JSON.parse(sub.selectedCakes).length : 0;
                          } catch {
                            cakesCount = 0;
                          }

                          try {
                            decorationsCount = sub.selectedDecorations ? JSON.parse(sub.selectedDecorations).length : 0;
                          } catch {
                            decorationsCount = 0;
                          }

                          return (
                            <tr key={sub.id} className="border-b border-gray-100 text-gray-900 hover:bg-purple-50 transition-colors duration-200">
                              <td className="py-4 font-mono text-sm">{sub.bookingId?.slice(0, 8)}...</td>
                              <td className="py-4">
                                <div className="font-medium text-gray-900">{sub.customerName}</div>
                                <div className="text-sm text-gray-600">{sub.customerPhone}</div>
                              </td>
                              <td className="py-4 text-sm text-gray-700">{new Date(sub.submittedAt).toLocaleDateString()}</td>
                              <td className="py-4 text-sm font-medium text-purple-600">{sub.selectedThemePrice ? `₹${sub.selectedThemePrice}` : '-'}</td>
                              <td className="py-4 text-sm text-center">
                                <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-xs font-medium">
                                  {cakesCount}
                                </span>
                              </td>
                              <td className="py-4 text-sm text-center">
                                <span className="bg-pink-100 text-pink-800 px-2 py-1 rounded-full text-xs font-medium">
                                  {decorationsCount}
                                </span>
                              </td>
                              <td className="py-4 text-emerald-600 font-bold">₹{sub.totalPointsUsed || 0}</td>
                              <td className="py-4 font-bold text-gray-900">₹{sub.finalAmountToPay || 0}</td>
                              <td className="py-4">
                                <Badge className={
                                  sub.paymentStatus === 'completed' ? 'bg-green-100 text-green-700 border-green-300' :
                                  sub.paymentStatus === 'free' ? 'bg-blue-100 text-blue-700 border-blue-300' :
                                  'bg-yellow-100 text-yellow-700 border-yellow-300'
                                }>
                                  {sub.paymentStatus}
                                </Badge>
                              </td>
                              <td className="py-4">
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedSubmission(sub);
                                      setShowSubmissionDetail(true);
                                    }}
                                    className="border-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                  {sub.paymentStatus === 'pending' && (
                                    <Button
                                      size="sm"
                                      onClick={() => updatePaymentMutation.mutate({ id: sub.id, status: 'completed' })}
                                      className="bg-green-600 hover:bg-green-700 text-white shadow-md"
                                    >
                                      Mark Paid
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
=======
                        {filteredSubmissions.map((sub: any) => (
                          <tr key={sub.id} className="border-b border-gray-100 text-gray-900 hover:bg-purple-50 transition-colors duration-200">
                            <td className="py-4 font-mono text-sm">{sub.bookingId?.slice(0, 8)}...</td>
                            <td className="py-4">
                              <div className="font-medium text-gray-900">{sub.customerName}</div>
                              <div className="text-sm text-gray-600">{sub.customerPhone}</div>
                            </td>
                            <td className="py-4 text-sm text-gray-700">{new Date(sub.submittedAt).toLocaleDateString()}</td>
                            <td className="py-4 text-sm font-medium text-purple-600">{sub.selectedThemePrice ? `₹${sub.selectedThemePrice}` : '-'}</td>
                            <td className="py-4 text-sm text-center">
                              <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-xs font-medium">
                                {sub.selectedCakes ? JSON.parse(sub.selectedCakes).length : 0}
                              </span>
                            </td>
                            <td className="py-4 text-sm text-center">
                              <span className="bg-pink-100 text-pink-800 px-2 py-1 rounded-full text-xs font-medium">
                                {sub.selectedDecorations ? JSON.parse(sub.selectedDecorations).length : 0}
                              </span>
                            </td>
                            <td className="py-4 text-emerald-600 font-bold">₹{sub.totalPointsUsed || 0}</td>
                            <td className="py-4 font-bold text-gray-900">₹{sub.finalAmountToPay || 0}</td>
                            <td className="py-4">
                              <Badge className={
                                sub.paymentStatus === 'completed' ? 'bg-green-100 text-green-700 border-green-300' :
                                sub.paymentStatus === 'free' ? 'bg-blue-100 text-blue-700 border-blue-300' :
                                'bg-yellow-100 text-yellow-700 border-yellow-300'
                              }>
                                {sub.paymentStatus}
                              </Badge>
                            </td>
                            <td className="py-4">
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedSubmission(sub);
                                    setShowSubmissionDetail(true);
                                  }}
                                  className="border-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300"
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                                {sub.paymentStatus === 'pending' && (
                                  <Button
                                    size="sm"
                                    onClick={() => updatePaymentMutation.mutate({ id: sub.id, status: 'completed' })}
                                    className="bg-green-600 hover:bg-green-700 text-white shadow-md"
                                  >
                                    Mark Paid
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 2: THEMES ==================== */}
          <TabsContent value="themes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Themes Management</CardTitle>
                  <Button
                    onClick={() => {
                      setEditingTheme(null);
                      setShowThemeModal(true);
                    }}
                    className="bg-rosae-red hover:bg-rosae-dark-red"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Theme
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {themesLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : (themes || []).length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No themes found. Click "Add Theme" to create one.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(themes || []).map((theme: any) => (
                      <div key={theme.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {theme.imageUrl ? (
                          <img 
                            src={theme.imageUrl} 
                            alt={theme.name} 
                            className="w-full h-40 object-cover rounded-lg mb-3" 
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <h3 className="text-white font-semibold mb-2">{theme.name}</h3>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{theme.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">₹{theme.price}</span>
                          <Badge className={theme.isActive ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {theme.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingTheme(theme);
                              setShowThemeModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteThemeMutation.mutate(theme.id)}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 3: CAKES ==================== */}
          <TabsContent value="cakes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Cakes Management</CardTitle>
                  <Button
                    onClick={() => {
                      setEditingCake(null);
                      setShowCakeModal(true);
                    }}
                    className="bg-rosae-red hover:bg-rosae-dark-red"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Cake
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {cakesLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : (cakes || []).length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No cakes found. Click "Add Cake" to create one.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(cakes || []).map((cake: any) => (
                      <div key={cake.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {cake.imageUrl ? (
                          <img 
                            src={cake.imageUrl} 
                            alt={cake.name} 
                            className="w-full h-40 object-cover rounded-lg mb-3" 
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <h3 className="text-white font-semibold mb-2">{cake.name}</h3>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{cake.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">₹{cake.price}</span>
                          <Badge className={cake.isActive ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {cake.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingCake(cake);
                              setShowCakeModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteCakeMutation.mutate(cake.id)}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 4: DECORATIONS ==================== */}
          <TabsContent value="decorations">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Decorations Management</CardTitle>
                  <div className="flex gap-4">
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                      <SelectTrigger className="w-[180px] bg-gray-800 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="balloons">Balloons</SelectItem>
                        <SelectItem value="lights">Lights</SelectItem>
                        <SelectItem value="flowers">Flowers</SelectItem>
                        <SelectItem value="props">Props</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={() => {
                        setEditingDecoration(null);
                        setShowDecorationModal(true);
                      }}
                      className="bg-rosae-red hover:bg-rosae-dark-red"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Decoration
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {decorationsLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : filteredDecorations.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No decorations found.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDecorations.map((deco: any) => (
                      <div key={deco.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {deco.imageUrl ? (
                          <img 
                            src={deco.imageUrl} 
                            alt={deco.name} 
                            className="w-full h-40 object-cover rounded-lg mb-3" 
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="text-white font-semibold">{deco.name}</h3>
                          <Badge variant="outline" className="text-xs">{deco.category}</Badge>
                        </div>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{deco.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">₹{deco.price}</span>
                          <Badge className={deco.isActive ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {deco.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingDecoration(deco);
                              setShowDecorationModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteDecorationMutation.mutate(deco.id)}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Theme Modal */}
        <ThemeFormModal
          isOpen={showThemeModal}
          onClose={() => {
            setShowThemeModal(false);
            setEditingTheme(null);
          }}
          theme={editingTheme}
          onSubmit={(data) => {
            if (editingTheme) {
              updateThemeMutation.mutate({ id: editingTheme.id, data });
            } else {
              createThemeMutation.mutate(data);
            }
          }}
        />

        {/* Cake Modal */}
        <CakeFormModal
          isOpen={showCakeModal}
          onClose={() => {
            setShowCakeModal(false);
            setEditingCake(null);
          }}
          cake={editingCake}
          onSubmit={(data: any) => {
            if (editingCake) {
              updateCakeMutation.mutate({ id: editingCake.id, data });
            } else {
              createCakeMutation.mutate(data);
            }
          }}
        />

        {/* Decoration Modal */}
        <DecorationFormModal
          isOpen={showDecorationModal}
          onClose={() => {
            setShowDecorationModal(false);
            setEditingDecoration(null);
          }}
          decoration={editingDecoration}
          onSubmit={(data) => {
            if (editingDecoration) {
              updateDecorationMutation.mutate({ id: editingDecoration.id, data });
            } else {
              createDecorationMutation.mutate(data);
            }
          }}
        />

        {/* Submission Detail Modal */}
        <SubmissionDetailModal
          isOpen={showSubmissionDetail}
          onClose={() => setShowSubmissionDetail(false)}
          submission={selectedSubmission}
        />
      </div>
    </Layout>
  );
}

// Theme Form Modal Component
function ThemeFormModal({ isOpen, onClose, theme, onSubmit }: any) {
  const [name, setName] = useState(theme?.name || "");
  const [description, setDescription] = useState(theme?.description || "");
  const [price, setPrice] = useState(theme?.price || "");
  const [imageUrl, setImageUrl] = useState(theme?.imageUrl || "");
  const [isActive, setIsActive] = useState(theme?.isActive ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, description, price: Number(price), imageUrl, isActive });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{theme ? 'Edit Theme' : 'Add New Theme'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          <div>
            <Label>Price (₹)</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img 
                  src={imageUrl} 
                  alt="Preview" 
                  className="w-full h-40 object-cover rounded-lg border border-gray-600" 
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Cake Form Modal Component
function CakeFormModal({ isOpen, onClose, cake, onSubmit }: any) {
  const [name, setName] = useState(cake?.name || "");
  const [description, setDescription] = useState(cake?.description || "");
  const [price, setPrice] = useState(cake?.price || "");
  const [imageUrl, setImageUrl] = useState(cake?.imageUrl || "");
  const [isActive, setIsActive] = useState(cake?.isActive ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, description, price: Number(price), imageUrl, isActive });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{cake ? 'Edit Cake' : 'Add New Cake'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          <div>
            <Label>Price (₹)</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img 
                  src={imageUrl} 
                  alt="Preview" 
                  className="w-full h-40 object-cover rounded-lg border border-gray-600" 
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Decoration Form Modal Component
function DecorationFormModal({ isOpen, onClose, decoration, onSubmit }: any) {
  const [name, setName] = useState(decoration?.name || "");
  const [category, setCategory] = useState(decoration?.category || "other");
  const [description, setDescription] = useState(decoration?.description || "");
  const [price, setPrice] = useState(decoration?.price || "");
  const [imageUrl, setImageUrl] = useState(decoration?.imageUrl || "");
  const [isActive, setIsActive] = useState(decoration?.isActive ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, category, description, price: Number(price), imageUrl, isActive });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{decoration ? 'Edit Decoration' : 'Add New Decoration'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="bg-gray-800 border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balloons">Balloons</SelectItem>
                <SelectItem value="lights">Lights</SelectItem>
                <SelectItem value="flowers">Flowers</SelectItem>
                <SelectItem value="props">Props</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          <div>
            <Label>Price (₹)</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img 
                  src={imageUrl} 
                  alt="Preview" 
                  className="w-full h-40 object-cover rounded-lg border border-gray-600" 
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Submission Detail Modal
function SubmissionDetailModal({ isOpen, onClose, submission }: any) {
  if (!submission) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle>Order Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <h3 className="text-sm text-gray-400">Customer Information</h3>
            <p className="text-white">{submission.customerName}</p>
            <p className="text-gray-300">{submission.customerPhone}</p>
          </div>
          <div>
            <h3 className="text-sm text-gray-400">Theme</h3>
            <p className="text-white">₹{submission.selectedThemePrice || 0} (Points used: ₹{submission.themePointsUsed || 0})</p>
          </div>
          <div>
            <h3 className="text-sm text-gray-400">Cakes</h3>
            <p className="text-white">Subtotal: ₹{submission.cakesSubtotal || 0} (Points used: ₹{submission.cakePointsUsed || 0})</p>
          </div>
          <div>
            <h3 className="text-sm text-gray-400">Decorations</h3>
            <p className="text-white">Subtotal: ₹{submission.decorationsSubtotal || 0} (Points used: ₹{submission.decorationPointsUsed || 0})</p>
          </div>
          <div className="border-t border-gray-600 pt-4">
            <div className="flex justify-between">
              <span>Total Points Used:</span>
              <span className="text-emerald-400 font-bold">₹{submission.totalPointsUsed || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Final Amount:</span>
              <span className="text-rosae-red font-bold text-xl">₹{submission.finalAmountToPay || 0}</span>
            </div>
          </div>
          {submission.customRequests && (
            <div>
              <h3 className="text-sm text-gray-400">Custom Requests</h3>
              <p className="text-white">{submission.customRequests}</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={onClose} className="bg-gray-700">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
