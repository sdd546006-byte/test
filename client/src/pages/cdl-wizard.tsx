/**
 * CDL Public Wizard - Customer Facing Page (Modern Light Theme)
 * Clean, professional design with sidebar for selections and pricing
 */

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Check, User, IndianRupee, CheckCircle, ShoppingCart, Sparkles, X, Plus, Minus } from "lucide-react";

export default function CDLWizard() {
    const [, navigate] = useLocation();
    const { toast } = useToast();
    const [currentStep, setCurrentStep] = useState(1);
    const [token, setToken] = useState("");

    // Customer selections
    const [selectedTheme, setSelectedTheme] = useState<any>(null);
    const [specialPersonName, setSpecialPersonName] = useState("");
    const [selectedCakes, setSelectedCakes] = useState<any[]>([]);
    const [selectedDecorations, setSelectedDecorations] = useState<any[]>([]);
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customRequests, setCustomRequests] = useState("");

    // Get token from URL
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        let urlToken = params.get("token");

        if (!urlToken) {
            const pathParts = window.location.pathname.split("/cdl/");
            if (pathParts.length > 1 && pathParts[1]) {
                urlToken = pathParts[1];
            }
        }

        if (urlToken) {
            const cleanToken = urlToken.split("?")[0].split("/")[0].trim();
            console.log("✅ CDL Token extracted:", cleanToken);
            setToken(cleanToken);
        } else {
            console.error("❌ No token found in URL - pathname:", window.location.pathname);
        }
    }, []);

    // Load CDL data
    const { data: cdlData, isLoading, error: cdlError } = useQuery({
        queryKey: ["/api/cdl/public", token],
        queryFn: async () => {
            console.log("🔄 Fetching CDL data for token:", token);
            const response = await fetch(`/api/cdl/public/${token}`);
            console.log("📡 Response status:", response.status);
            if (!response.ok) {
                const error = await response.json();
                console.error("❌ API Error:", error);
                throw new Error(error.error || "Failed to load CDL data");
            }
            const data = await response.json();
            console.log("✅ CDL Data loaded successfully");
            return data;
        },
        enabled: !!token,
        retry: 2,
    });

    // Show error toast if loading fails
    useEffect(() => {
        if (cdlError) {
            console.error("❌ CDL Error:", cdlError);
            toast({
                title: "Error Loading CDL",
                description: cdlError instanceof Error ? cdlError.message : "Failed to load",
                variant: "destructive",
            });
        }
    }, [cdlError, toast]);

    // Submit mutation
    const submitMutation = useMutation({
        mutationFn: async () => {
            const response = await fetch(`/api/cdl/public/${token}/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customerName,
                    customerPhone,
                    selectedTheme: selectedTheme ? { id: selectedTheme.id } : null,
                    selectedCakes: selectedCakes.map(c => ({ id: c.id, quantity: c.quantity || 1 })),
                    selectedDecorations: selectedDecorations.map(d => ({ id: d.id, quantity: d.quantity || 1 })),
                    customRequests,
                    specialPersonName,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to submit");
            }

            return await response.json();
        },
        onSuccess: () => {
            setCurrentStep(5);
            toast({ title: "Success!", description: "Your preferences have been saved!" });
        },
        onError: (error: Error) => {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        },
    });

    const handleThemeSelect = (theme: any) => {
        setSelectedTheme(theme);
    };

    const handleCakeToggle = (cake: any) => {
        const existing = selectedCakes.find(c => c.id === cake.id);
        if (existing) {
            setSelectedCakes(selectedCakes.filter(c => c.id !== cake.id));
        } else {
            setSelectedCakes([...selectedCakes, { ...cake, quantity: 1 }]);
        }
    };

    const handleDecorationToggle = (deco: any) => {
        const existing = selectedDecorations.find(d => d.id === deco.id);
        if (existing) {
            setSelectedDecorations(selectedDecorations.filter(d => d.id !== deco.id));
        } else {
            setSelectedDecorations([...selectedDecorations, { ...deco, quantity: 1 }]);
        }
    };

    const calculateTotals = () => {
        const themeTotal = selectedTheme?.price || 0;
        const cakesTotal = selectedCakes.reduce((sum, c) => sum + (c.price * (c.quantity || 1)), 0);
        const decorationsTotal = selectedDecorations.reduce((sum, d) => sum + (d.price * (d.quantity || 1)), 0);

        const subtotal = themeTotal + cakesTotal + decorationsTotal;

        const themePointsUsed = Math.min(themeTotal, cdlData?.points?.themePoints || 0);
        const cakePointsUsed = Math.min(cakesTotal, cdlData?.points?.cakePoints || 0);
        const decorationPointsUsed = Math.min(decorationsTotal, cdlData?.points?.decorationPoints || 0);

        const totalPointsUsed = themePointsUsed + cakePointsUsed + decorationPointsUsed;
        const finalAmount = Math.max(0, subtotal - totalPointsUsed);

        return {
            subtotal,
            themePointsUsed,
            cakePointsUsed,
            decorationPointsUsed,
            totalPointsUsed,
            finalAmount,
        };
    };

    const updateCakeQuantity = (cakeId: string, delta: number) => {
        setSelectedCakes(prev => prev.map(cake => 
            cake.id === cakeId 
                ? { ...cake, quantity: Math.max(0, (cake.quantity || 1) + delta) }
                : cake
        ).filter(cake => cake.quantity > 0));
    };

    const updateDecorationQuantity = (decoId: string, delta: number) => {
        setSelectedDecorations(prev => prev.map(deco => 
            deco.id === decoId 
                ? { ...deco, quantity: Math.max(0, (deco.quantity || 1) + delta) }
                : deco
        ).filter(deco => deco.quantity > 0));
    };

    const totals = calculateTotals();
    const progress = (currentStep / 5) * 100;

    // Sidebar Component
    const OrderSidebar = () => (
<<<<<<< HEAD
        <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl p-8 sticky top-6">
            <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                    <ShoppingCart className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Your Selection</h3>
            </div>

            {/* Booking Info */}
            <div className="mb-8 p-5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 shadow-inner">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                        <User className="w-4 h-4 text-indigo-600" />
                    </div>
                    <p className="text-sm text-indigo-700 font-semibold">Booking Details</p>
                </div>
                <p className="text-indigo-900 font-bold text-lg">
                    {cdlData?.booking?.bookingDate ? new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                    }) : 'N/A'}
                </p>
                <p className="text-indigo-700 text-sm mt-1">{cdlData?.booking?.timeSlot} • {cdlData?.booking?.theatreName}</p>
            </div>

            <div className="space-y-4 mb-8">
                {/* Theme */}
                {selectedTheme && (
                    <div className="group flex items-center gap-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl border border-purple-100 hover:shadow-md transition-all duration-300">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                            <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                            <p className="font-bold text-gray-900 text-lg">{selectedTheme.name}</p>
                            <p className="text-sm text-purple-700 font-medium">For {specialPersonName || 'your celebration'}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-xl text-gray-900">
                                {totals.themePointsUsed >= selectedTheme.price ? (
                                    <span className="text-emerald-600">FREE</span>
=======
        <div className="bg-white border border-gray-200 rounded-2xl shadow-xl p-6 sticky top-4">
            <div className="flex items-center gap-2 mb-6">
                <ShoppingCart className="w-5 h-5 text-purple-600" />
                <h3 className="text-lg font-bold text-gray-900">Your Selection</h3>
            </div>

            {/* Booking Info */}
            <div className="mb-6 p-4 bg-purple-50 rounded-xl border border-purple-100">
                <p className="text-sm text-purple-700 font-medium">Booking Date</p>
                <p className="text-purple-900 font-semibold">
                    {cdlData?.booking?.bookingDate ? new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        month: 'short', 
                        day: 'numeric'
                    }) : 'N/A'}
                </p>
            </div>

            <div className="space-y-4 mb-6">
                {/* Theme */}
                {selectedTheme && (
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-purple-600" />
                        </div>
                        <div className="flex-1">
                            <p className="font-medium text-gray-900">{selectedTheme.name}</p>
                            <p className="text-sm text-gray-600">For {specialPersonName}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-semibold text-gray-900">
                                {totals.themePointsUsed >= selectedTheme.price ? (
                                    <span className="text-green-600">FREE</span>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                                ) : (
                                    `₹${selectedTheme.price - totals.themePointsUsed}`
                                )}
                            </p>
                            {totals.themePointsUsed > 0 && (
<<<<<<< HEAD
                                <p className="text-xs text-emerald-600 font-medium">₹{totals.themePointsUsed} credits used</p>
=======
                                <p className="text-xs text-green-600">₹{totals.themePointsUsed} credit applied</p>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                            )}
                        </div>
                    </div>
                )}

                {/* Cakes */}
                {selectedCakes.map(cake => (
<<<<<<< HEAD
                    <div key={cake.id} className="group flex items-center gap-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-100 hover:shadow-md transition-all duration-300">
                        <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg text-2xl">
                            🎂
                        </div>
                        <div className="flex-1">
                            <p className="font-bold text-gray-900 text-lg">{cake.name}</p>
                            <p className="text-sm text-amber-700 font-medium">Quantity: {cake.quantity || 1}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-xl text-gray-900">₹{cake.price * (cake.quantity || 1)}</p>
                            <p className="text-xs text-amber-600">₹{cake.price} each</p>
=======
                    <div key={cake.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center text-lg">
                            🎂
                        </div>
                        <div className="flex-1">
                            <p className="font-medium text-gray-900">{cake.name}</p>
                            <p className="text-sm text-gray-600">Qty: {cake.quantity || 1}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-semibold text-gray-900">₹{cake.price * (cake.quantity || 1)}</p>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                        </div>
                    </div>
                ))}

                {/* Decorations */}
                {selectedDecorations.map(deco => (
<<<<<<< HEAD
                    <div key={deco.id} className="group flex items-center gap-4 p-4 bg-gradient-to-r from-rose-50 to-pink-50 rounded-2xl border border-rose-100 hover:shadow-md transition-all duration-300">
                        <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg text-2xl">
                            🎈
                        </div>
                        <div className="flex-1">
                            <p className="font-bold text-gray-900 text-lg">{deco.name}</p>
                            <p className="text-sm text-rose-700 font-medium">Quantity: {deco.quantity || 1}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-xl text-gray-900">₹{deco.price * (deco.quantity || 1)}</p>
                            <p className="text-xs text-rose-600">₹{deco.price} each</p>
=======
                    <div key={deco.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center text-lg">
                            🎈
                        </div>
                        <div className="flex-1">
                            <p className="font-medium text-gray-900">{deco.name}</p>
                            <p className="text-sm text-gray-600">Qty: {deco.quantity || 1}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-semibold text-gray-900">₹{deco.price * (deco.quantity || 1)}</p>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                        </div>
                    </div>
                ))}

                {/* Empty state */}
                {!selectedTheme && selectedCakes.length === 0 && selectedDecorations.length === 0 && (
<<<<<<< HEAD
                    <div className="text-center py-12 text-gray-500">
                        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <ShoppingCart className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-lg font-medium text-gray-700">Your selections will appear here</p>
                        <p className="text-sm text-gray-500 mt-1">Start by choosing a theme above</p>
=======
                    <div className="text-center py-8 text-gray-500">
                        <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p>Your selections will appear here</p>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                    </div>
                )}
            </div>

            {/* Totals */}
<<<<<<< HEAD
            <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-2xl p-6 border border-gray-200">
                <h4 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                        <IndianRupee className="w-4 h-4 text-white" />
                    </div>
                    Order Summary
                </h4>

                <div className="space-y-3">
                    <div className="flex justify-between text-gray-700">
                        <span className="font-medium">Subtotal</span>
                        <span className="font-semibold">₹{totals.subtotal}</span>
                    </div>
                    {totals.totalPointsUsed > 0 && (
                        <div className="flex justify-between text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg">
                            <span className="font-medium">Credits Applied</span>
                            <span className="font-bold">-₹{totals.totalPointsUsed}</span>
                        </div>
                    )}
                    <div className="border-t-2 border-gray-300 pt-3 flex justify-between text-2xl font-bold text-gray-900">
                        <span>Total to Pay</span>
                        <span className={totals.finalAmount === 0 ? "text-emerald-600" : "text-indigo-600"}>
                            {totals.finalAmount === 0 ? "FREE ✨" : `₹${totals.finalAmount}`}
                        </span>
                    </div>
                </div>

                {totals.finalAmount === 0 && (
                    <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <p className="text-emerald-700 text-sm font-medium text-center">
                            🎉 Congratulations! Your credits cover everything!
                        </p>
                    </div>
                )}
=======
            <div className="border-t border-gray-200 pt-4 space-y-2">
                <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₹{totals.subtotal}</span>
                </div>
                {totals.totalPointsUsed > 0 && (
                    <div className="flex justify-between text-green-600">
                        <span>Credits Applied</span>
                        <span>-₹{totals.totalPointsUsed}</span>
                    </div>
                )}
                <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t border-gray-200">
                    <span>Total</span>
                    <span className={totals.finalAmount === 0 ? "text-green-600" : "text-purple-600"}>
                        {totals.finalAmount === 0 ? "FREE" : `₹${totals.finalAmount}`}
                    </span>
                </div>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
            </div>
        </div>
    );

    if (isLoading || !token) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mb-4 mx-auto" />
                    <p className="text-gray-600 text-lg">Loading your experience...</p>
                </div>
            </div>
        );
    }

    if (!cdlData) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center p-4">
                <Card className="max-w-md shadow-xl border-0">
                    <CardContent className="p-8 text-center">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <X className="w-8 h-8 text-red-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
                        <p className="text-gray-600">This link is invalid or has expired.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
<<<<<<< HEAD
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
            <div className="container mx-auto px-4 py-8 max-w-6xl">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl">
                            <Sparkles className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 bg-clip-text text-transparent">
                                ROSAE Theatre
                            </h1>
                            <p className="text-gray-600 text-xl font-medium">Craft Your Dream Celebration</p>
                        </div>
                    </div>

                    {/* Available Credits Display */}
                    {cdlData.points.totalPoints > 0 && (
                        <div className="inline-flex items-center gap-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-3xl px-8 py-4 shadow-xl backdrop-blur-sm">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg">
                                <IndianRupee className="w-6 h-6 text-white" />
                            </div>
                            <div className="text-left">
                                <p className="text-xs text-emerald-700 font-semibold uppercase tracking-wider">Available Credits</p>
                                <p className="text-emerald-600 font-bold text-3xl">₹{cdlData.points.totalPoints}</p>
=======
        <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100">
            <div className="container mx-auto px-4 py-8">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-3">
                        ROSAE Theatre
                    </h1>
                    <p className="text-gray-600 text-lg mb-6">Customize Your Perfect Experience</p>
                    
                    {/* Available Credits Display */}
                    {cdlData.points.totalPoints > 0 && (
                        <div className="inline-flex items-center gap-3 bg-gradient-to-r from-green-100 to-green-50 border-2 border-green-200 rounded-2xl px-6 py-3 shadow-lg">
                            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center shadow-md">
                                <IndianRupee className="w-5 h-5 text-white" />
                            </div>
                            <div className="text-left">
                                <p className="text-xs text-green-700 font-medium uppercase tracking-wide">Available Credits</p>
                                <p className="text-green-600 font-bold text-2xl">₹{cdlData.points.totalPoints}</p>
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                            </div>
                        </div>
                    )}
                </div>

                {/* Progress Steps */}
<<<<<<< HEAD
                <div className="flex justify-center items-center gap-4 mb-12">
                    {[
                        { num: 1, label: "Theme", icon: Sparkles },
                        { num: 2, label: "Cakes", icon: null },
                        { num: 3, label: "Decor", icon: null },
                        { num: 4, label: "Review", icon: User },
                        { num: 5, label: "Done", icon: CheckCircle }
                    ].map((step) => (
                        <div key={step.num} className="flex items-center">
                            <div className={`flex flex-col items-center transition-all duration-500 ${
                                step.num < currentStep ? "text-emerald-600 scale-110" :
                                step.num === currentStep ? "text-indigo-700 scale-110" : "text-gray-400"
                            }`}>
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold transition-all duration-500 shadow-lg ${
                                    step.num < currentStep
                                        ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-200"
                                        : step.num === currentStep
                                            ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-200 animate-pulse"
                                            : "bg-gray-200 text-gray-500 shadow-gray-100"
                                }`}>
                                    {step.num < currentStep ? (
                                        <Check className="w-6 h-6" />
                                    ) : step.icon ? (
                                        <step.icon className="w-6 h-6" />
                                    ) : (
                                        step.num
                                    )}
                                </div>
                                <span className={`text-sm mt-2 font-semibold transition-all duration-300 ${
                                    step.num <= currentStep ? "text-gray-900" : "text-gray-500"
                                }`}>
                                    {step.label}
                                </span>
                            </div>
                            {step.num < 5 && (
                                <div className={`w-12 h-1 mx-3 rounded-full transition-all duration-500 ${
                                    step.num < currentStep ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gray-300"
                                }`} />
=======
                <div className="flex justify-center items-center gap-3 mb-10">
                    {[
                        { num: 1, label: "Theme" },
                        { num: 2, label: "Cakes" },
                        { num: 3, label: "Decor" },
                        { num: 4, label: "Review" },
                        { num: 5, label: "Done" }
                    ].map((step) => (
                        <div key={step.num} className="flex items-center">
                            <div className={`flex flex-col items-center ${step.num < currentStep ? "text-purple-600" : step.num === currentStep ? "text-purple-700" : "text-gray-400"}`}>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-300 ${
                                    step.num < currentStep 
                                        ? "bg-purple-600 text-white shadow-lg" 
                                        : step.num === currentStep 
                                            ? "bg-purple-100 text-purple-700 border-2 border-purple-600" 
                                            : "bg-gray-200 text-gray-500"
                                }`}>
                                    {step.num < currentStep ? <Check className="w-5 h-5" /> : step.num}
                                </div>
                                <span className="text-xs mt-1 font-medium">{step.label}</span>
                            </div>
                            {step.num < 5 && (
                                <div className={`w-8 h-0.5 mx-2 ${step.num < currentStep ? "bg-purple-600" : "bg-gray-300"}`} />
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                            )}
                        </div>
                    ))}
                </div>

                {/* Main Content with Sidebar */}
                <div className="flex gap-8 max-w-7xl mx-auto">
                    {/* Main Content Area */}
                    <div className="flex-1 min-w-0">

                        {/* Step 1: Theme Selection */}
                        {currentStep === 1 && (
                            <div className="space-y-8">
                                <div className="text-center">
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">
                                        Choose Your Occasion
                                    </h2>
                                    <p className="text-gray-600">Select the perfect theme for your celebration</p>
                                </div>

                                {/* Theme Grid */}
<<<<<<< HEAD
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
=======
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                                    {(cdlData.themes || []).map((theme: any) => (
                                        <div
                                            key={theme.id}
                                            onClick={() => handleThemeSelect(theme)}
                                            className="cursor-pointer group"
                                        >
<<<<<<< HEAD
                                            <Card className={`overflow-hidden transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 border-0 ${
                                                selectedTheme?.id === theme.id
                                                    ? "ring-4 ring-indigo-300 shadow-2xl bg-gradient-to-br from-indigo-50 to-purple-50 scale-105"
                                                    : "hover:ring-2 hover:ring-indigo-200 bg-white"
                                            }`}>
                                                <CardContent className="p-0">
                                                    <div className="aspect-[4/3] relative overflow-hidden rounded-t-xl">
                                                        <img
                                                            src={theme.imageUrl}
                                                            alt={theme.name}
                                                            className="w-full h-full object-cover transition-all duration-500 group-hover:scale-110"
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = 'https://via.placeholder.com/400x300/E5E7EB/6B7280?text=' + encodeURIComponent(theme.name);
                                                            }}
                                                        />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                                        {selectedTheme?.id === theme.id && (
                                                            <div className="absolute inset-0 bg-indigo-900/30 flex items-center justify-center backdrop-blur-sm">
                                                                <div className="bg-white rounded-full p-4 shadow-2xl animate-bounce">
                                                                    <Check className="w-8 h-8 text-indigo-600" />
                                                                </div>
                                                            </div>
                                                        )}
                                                        {cdlData.points.themePoints >= theme.price && (
                                                            <div className="absolute top-3 right-3">
                                                                <Badge className="bg-emerald-500 text-white border-0 shadow-lg">FREE</Badge>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="p-6">
                                                        <h3 className="font-bold text-gray-900 text-xl text-center mb-2 group-hover:text-indigo-700 transition-colors">
                                                            {theme.name}
                                                        </h3>
                                                        <p className="text-sm text-gray-600 text-center line-clamp-2 mb-4 leading-relaxed">
                                                            {theme.description}
                                                        </p>
                                                        <div className="flex items-center justify-center">
                                                            <div className="text-center">
                                                                <span className={`font-bold text-2xl ${
                                                                    cdlData.points.themePoints >= theme.price
                                                                        ? "text-emerald-600"
                                                                        : "text-indigo-600"
                                                                }`}>
                                                                    {cdlData.points.themePoints >= theme.price ? "FREE" : `₹${theme.price}`}
                                                                </span>
                                                                {cdlData.points.themePoints >= theme.price && (
                                                                    <p className="text-xs text-emerald-600 mt-1">Using ₹{theme.price} credits</p>
                                                                )}
                                                            </div>
=======
                                            <Card className={`overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                                                selectedTheme?.id === theme.id
                                                    ? "ring-4 ring-purple-300 shadow-2xl bg-purple-50"
                                                    : "hover:ring-2 hover:ring-purple-200"
                                            }`}>
                                                <CardContent className="p-0">
                                                    <div className="aspect-[4/3] relative overflow-hidden">
                                                        <img
                                                            src={theme.imageUrl}
                                                            alt={theme.name}
                                                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = 'https://via.placeholder.com/300x225/E5E7EB/6B7280?text=' + encodeURIComponent(theme.name);
                                                            }}
                                                        />
                                                        {selectedTheme?.id === theme.id && (
                                                            <div className="absolute inset-0 bg-purple-900/20 flex items-center justify-center">
                                                                <div className="bg-white rounded-full p-3 shadow-xl">
                                                                    <Check className="w-6 h-6 text-purple-600" />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="p-4">
                                                        <h3 className="font-semibold text-gray-900 text-center mb-1">{theme.name}</h3>
                                                        <p className="text-sm text-gray-600 text-center line-clamp-2">{theme.description}</p>
                                                        <div className="mt-2 flex items-center justify-center">
                                                            <span className="text-purple-600 font-bold">₹{theme.price}</span>
                                                            {cdlData.points.themePoints >= theme.price && (
                                                                <Badge className="ml-2 bg-green-100 text-green-700 border-green-200">FREE</Badge>
                                                            )}
>>>>>>> cb62fde7cbbd547a50cb56fc877bdb88ce35b283
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>
                                    ))}
                                </div>

                                {/* Special Person Name Input */}
                                {selectedTheme && (
                                    <Card className="max-w-2xl mx-auto shadow-xl border-0 animate-in fade-in slide-in-from-bottom duration-500">
                                        <CardContent className="p-8">
                                            <div className="text-center mb-6">
                                                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                    <User className="w-8 h-8 text-purple-600" />
                                                </div>
                                                <h3 className="text-xl font-bold text-gray-900 mb-2">Almost there!</h3>
                                                <p className="text-gray-600">Tell us who this celebration is for</p>
                                            </div>
                                            
                                            <div className="space-y-4">
                                                <Label htmlFor="specialPersonName" className="text-gray-900 font-semibold block">
                                                    Name of the {selectedTheme.name.toLowerCase().includes('birthday') ? 'birthday person' : 'special person'} *
                                                </Label>
                                                <Input
                                                    id="specialPersonName"
                                                    value={specialPersonName}
                                                    onChange={(e) => setSpecialPersonName(e.target.value)}
                                                    placeholder="Enter their name"
                                                    className="h-12 text-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl"
                                                />
                                                <Button
                                                    onClick={() => setCurrentStep(2)}
                                                    disabled={!specialPersonName.trim()}
                                                    className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white h-12 text-lg rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                                                >
                                                    Continue to Cakes <ChevronRight className="w-5 h-5 ml-2" />
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}

                        {/* Step 2: Cake Selection */}
                        {currentStep === 2 && (
                            <div className="space-y-8">
                                <div className="text-center">
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">
                                        Choose Your Cakes
                                    </h2>
                                    <p className="text-gray-600">Select delicious cakes for your celebration</p>
                                    {cdlData.points.cakePoints > 0 && (
                                        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-100 to-green-50 border border-green-200 rounded-full px-4 py-2 mt-4">
                                            <IndianRupee className="w-4 h-4 text-green-600" />
                                            <span className="text-sm text-green-700 font-medium">Cake Credits: <strong>₹{cdlData.points.cakePoints}</strong></span>
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                    {(cdlData.cakes || []).map((cake: any) => {
                                        const isSelected = selectedCakes.some(c => c.id === cake.id);
                                        const selectedCake = selectedCakes.find(c => c.id === cake.id);
                                        const imageUrl = cake.imageUrl || (cake.images ? JSON.parse(cake.images)[0] : '');

                                        return (
                                            <Card key={cake.id} className={`overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                                                isSelected ? "ring-4 ring-amber-300 shadow-2xl bg-amber-50" : "hover:ring-2 hover:ring-amber-200"
                                            }`}>
                                                <CardContent className="p-0">
                                                    <div 
                                                        className="aspect-[4/3] relative overflow-hidden cursor-pointer"
                                                        onClick={() => handleCakeToggle(cake)}
                                                    >
                                                        {imageUrl ? (
                                                            <img
                                                                src={imageUrl}
                                                                alt={cake.name}
                                                                className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                                                                onError={(e) => {
                                                                    e.currentTarget.onerror = null;
                                                                    e.currentTarget.src = 'https://via.placeholder.com/300x225/FEF3C7/D97706?text=' + encodeURIComponent('🎂 ' + cake.name);
                                                                }}
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-5xl">
                                                                🎂
                                                            </div>
                                                        )}
                                                        {isSelected && (
                                                            <div className="absolute inset-0 bg-amber-900/20 flex items-center justify-center">
                                                                <div className="bg-white rounded-full p-3 shadow-xl">
                                                                    <Check className="w-6 h-6 text-amber-600" />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="p-4">
                                                        <h3 className="font-semibold text-gray-900 text-center mb-1">{cake.name}</h3>
                                                        <p className="text-sm text-gray-600 text-center line-clamp-2 mb-2">{cake.description}</p>
                                                        
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-amber-600 font-bold">₹{cake.price}</span>
                                                            {isSelected ? (
                                                                <div className="flex items-center gap-2">
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            updateCakeQuantity(cake.id, -1);
                                                                        }}
                                                                        className="h-8 w-8 p-0 border-amber-300 hover:bg-amber-100"
                                                                    >
                                                                        <Minus className="w-4 h-4" />
                                                                    </Button>
                                                                    <span className="font-semibold min-w-[2rem] text-center">{selectedCake?.quantity || 1}</span>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            updateCakeQuantity(cake.id, 1);
                                                                        }}
                                                                        className="h-8 w-8 p-0 border-amber-300 hover:bg-amber-100"
                                                                    >
                                                                        <Plus className="w-4 h-4" />
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleCakeToggle(cake);
                                                                    }}
                                                                    className="bg-amber-600 hover:bg-amber-700 text-white"
                                                                >
                                                                    Add
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 justify-between max-w-2xl mx-auto">
                                    <Button
                                        onClick={() => setCurrentStep(1)}
                                        variant="outline"
                                        className="border-2 border-gray-300 hover:bg-gray-50 h-12 px-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                    </Button>
                                    <Button
                                        onClick={() => setCurrentStep(3)}
                                        className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white h-12 px-8"
                                    >
                                        Continue to Decorations <ChevronRight className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Decorations */}
                        {currentStep === 3 && (
                            <div className="space-y-8">
                                <div className="text-center">
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">
                                        Choose Your Decorations
                                    </h2>
                                    <p className="text-gray-600">Add beautiful decorations to enhance your celebration</p>
                                    {cdlData.points.decorationPoints > 0 && (
                                        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-100 to-green-50 border border-green-200 rounded-full px-4 py-2 mt-4">
                                            <IndianRupee className="w-4 h-4 text-green-600" />
                                            <span className="text-sm text-green-700 font-medium">Decoration Credits: <strong>₹{cdlData.points.decorationPoints}</strong></span>
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                    {(cdlData.decorations || []).map((deco: any) => {
                                        const isSelected = selectedDecorations.some(d => d.id === deco.id);
                                        const selectedDeco = selectedDecorations.find(d => d.id === deco.id);
                                        let imageUrl = '';
                                        if (deco.imageUrl) {
                                            imageUrl = deco.imageUrl;
                                        } else if (deco.images) {
                                            try {
                                                const imagesArray = JSON.parse(deco.images);
                                                imageUrl = imagesArray[0] || '';
                                            } catch {
                                                imageUrl = '';
                                            }
                                        }

                                        const categoryEmoji: any = {
                                            balloons: '🎈',
                                            lights: '💡',
                                            flowers: '🌸',
                                            props: '🎭',
                                            other: '✨'
                                        };

                                        const categoryColors: any = {
                                            balloons: { bg: 'bg-pink-100', ring: 'ring-pink-300', hover: 'hover:ring-pink-200', accent: 'text-pink-600' },
                                            lights: { bg: 'bg-yellow-100', ring: 'ring-yellow-300', hover: 'hover:ring-yellow-200', accent: 'text-yellow-600' },
                                            flowers: { bg: 'bg-rose-100', ring: 'ring-rose-300', hover: 'hover:ring-rose-200', accent: 'text-rose-600' },
                                            props: { bg: 'bg-indigo-100', ring: 'ring-indigo-300', hover: 'hover:ring-indigo-200', accent: 'text-indigo-600' },
                                            other: { bg: 'bg-purple-100', ring: 'ring-purple-300', hover: 'hover:ring-purple-200', accent: 'text-purple-600' }
                                        };

                                        const colors = categoryColors[deco.category] || categoryColors.other;

                                        return (
                                            <Card key={deco.id} className={`overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                                                isSelected 
                                                    ? `ring-4 ${colors.ring} shadow-2xl ${colors.bg}` 
                                                    : `${colors.hover}`
                                            }`}>
                                                <CardContent className="p-0">
                                                    <div 
                                                        className="aspect-[4/3] relative overflow-hidden cursor-pointer"
                                                        onClick={() => handleDecorationToggle(deco)}
                                                    >
                                                        {imageUrl ? (
                                                            <img
                                                                src={imageUrl}
                                                                alt={deco.name}
                                                                className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                                                                onError={(e) => {
                                                                    e.currentTarget.onerror = null;
                                                                    e.currentTarget.src = 'https://via.placeholder.com/300x225/F3F4F6/6B7280?text=' + encodeURIComponent((categoryEmoji[deco.category] || '✨') + ' ' + deco.name);
                                                                }}
                                                            />
                                                        ) : (
                                                            <div className={`w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-4xl`}>
                                                                {categoryEmoji[deco.category] || '✨'}
                                                            </div>
                                                        )}
                                                        {isSelected && (
                                                            <div className="absolute inset-0 bg-purple-900/20 flex items-center justify-center">
                                                                <div className="bg-white rounded-full p-3 shadow-xl">
                                                                    <Check className="w-6 h-6 text-purple-600" />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="p-4">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <Badge variant="outline" className="text-xs">{deco.category}</Badge>
                                                        </div>
                                                        <h3 className="font-semibold text-gray-900 mb-1">{deco.name}</h3>
                                                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">{deco.description}</p>
                                                        
                                                        <div className="flex items-center justify-between">
                                                            <span className={`font-bold ${colors.accent}`}>₹{deco.price}</span>
                                                            {isSelected ? (
                                                                <div className="flex items-center gap-2">
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            updateDecorationQuantity(deco.id, -1);
                                                                        }}
                                                                        className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100"
                                                                    >
                                                                        <Minus className="w-4 h-4" />
                                                                    </Button>
                                                                    <span className="font-semibold min-w-[2rem] text-center">{selectedDeco?.quantity || 1}</span>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            updateDecorationQuantity(deco.id, 1);
                                                                        }}
                                                                        className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100"
                                                                    >
                                                                        <Plus className="w-4 h-4" />
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDecorationToggle(deco);
                                                                    }}
                                                                    className="bg-purple-600 hover:bg-purple-700 text-white"
                                                                >
                                                                    Add
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>

                                {/* Custom Requests */}
                                <Card className="max-w-2xl mx-auto shadow-xl border-0">
                                    <CardContent className="p-6">
                                        <div className="flex items-center gap-2 mb-4">
                                            <Sparkles className="w-5 h-5 text-purple-600" />
                                            <Label className="text-gray-900 font-semibold">
                                                Any special requests? (Optional)
                                            </Label>
                                        </div>
                                        <textarea
                                            value={customRequests}
                                            onChange={(e) => setCustomRequests(e.target.value)}
                                            className="w-full p-4 border-2 border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl resize-none transition-all duration-200"
                                            rows={3}
                                            placeholder="Tell us about specific colors, arrangements, or special touches you'd like..."
                                        />
                                    </CardContent>
                                </Card>

                                <div className="flex flex-col sm:flex-row gap-3 justify-between max-w-2xl mx-auto">
                                    <Button
                                        onClick={() => setCurrentStep(2)}
                                        variant="outline"
                                        className="border-2 border-gray-300 hover:bg-gray-50 h-12 px-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                    </Button>
                                    <Button
                                        onClick={() => setCurrentStep(4)}
                                        className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white h-12 px-8"
                                    >
                                        Review Order <ChevronRight className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        )}

                {/* Step 4: Review & Submit */}
                {currentStep === 4 && (
                    <div className="space-y-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">
                            Review Your Selection
                        </h2>

                        <Card className="max-w-2xl mx-auto border-gray-200 shadow-xl">
                            <CardContent className="p-6 md:p-8">
                                {/* Order Summary */}
                                <div className="space-y-4 mb-8">
                                    <h3 className="font-bold text-lg text-gray-900 border-b pb-2">Your Order</h3>
                                    
                                    {selectedTheme && (
                                        <div className="flex items-center gap-4 p-4 bg-purple-50 rounded-xl">
                                            <div className="w-16 h-16 bg-purple-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎭
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{selectedTheme.name}</p>
                                                <p className="text-sm text-gray-600">For {specialPersonName}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{selectedTheme.price}</p>
                                        </div>
                                    )}

                                    {selectedCakes.map(cake => (
                                        <div key={cake.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                                            <div className="w-16 h-16 bg-amber-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎂
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{cake.name}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{cake.price}</p>
                                        </div>
                                    ))}

                                    {selectedDecorations.map(deco => (
                                        <div key={deco.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                                            <div className="w-16 h-16 bg-pink-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎈
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{deco.name}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{deco.price}</p>
                                        </div>
                                    ))}
                                </div>

                                {/* Pricing Breakdown */}
                                <div className="bg-gray-50 rounded-2xl p-6 space-y-3 mb-8">
                                    <div className="flex justify-between text-gray-700">
                                        <span>Subtotal</span>
                                        <span className="font-semibold">₹{totals.subtotal}</span>
                                    </div>
                                    {totals.totalPointsUsed > 0 && (
                                        <div className="flex justify-between text-green-600">
                                            <span>Credits Applied</span>
                                            <span className="font-semibold">-₹{totals.totalPointsUsed}</span>
                                        </div>
                                    )}
                                    <div className="border-t-2 border-gray-200 pt-3 flex justify-between text-xl font-bold text-gray-900">
                                        <span>Total to Pay</span>
                                        <span className="text-purple-600">₹{totals.finalAmount}</span>
                                    </div>
                                </div>

                                {/* Customer Details */}
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="customerName" className="text-gray-900 font-semibold mb-2 block">
                                            Your Name *
                                        </Label>
                                        <Input
                                            id="customerName"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="h-12 border-2 border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                                            placeholder="Enter your name"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="customerPhone" className="text-gray-900 font-semibold mb-2 block">
                                            Phone Number *
                                        </Label>
                                        <Input
                                            id="customerPhone"
                                            type="tel"
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            className="h-12 border-2 border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                                            placeholder="Enter your phone number"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 mt-8">
                                    <Button
                                        onClick={() => setCurrentStep(3)}
                                        variant="outline"
                                        className="border-2 border-gray-300 h-14 px-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                    </Button>
                                    <Button
                                        onClick={() => submitMutation.mutate()}
                                        disabled={submitMutation.isPending || !customerName || !customerPhone}
                                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white h-14 px-8 text-lg disabled:opacity-50"
                                    >
                                        {submitMutation.isPending ? "Submitting..." : totals.finalAmount > 0 ? "Submit & Pay" : "Submit"}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                        {/* Step 4: Review & Submit - Updated to match light theme */}
                        {currentStep === 4 && (
                            <div className="space-y-8">
                                <div className="text-center">
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">
                                        Review Your Selection
                                    </h2>
                                    <p className="text-gray-600">Confirm your choices and provide your details</p>
                                </div>

                                <Card className="max-w-2xl mx-auto shadow-xl border-0">
                                    <CardContent className="p-8">
                                        {/* Customer Details First */}
                                        <div className="space-y-6 mb-8">
                                            <h3 className="text-lg font-bold text-gray-900 border-b pb-2">Your Details</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <Label htmlFor="customerName" className="text-gray-900 font-semibold mb-2 block">
                                                        Your Name *
                                                    </Label>
                                                    <Input
                                                        id="customerName"
                                                        value={customerName}
                                                        onChange={(e) => setCustomerName(e.target.value)}
                                                        className="h-12 border-2 border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl"
                                                        placeholder="Enter your name"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="customerPhone" className="text-gray-900 font-semibold mb-2 block">
                                                        Phone Number *
                                                    </Label>
                                                    <Input
                                                        id="customerPhone"
                                                        type="tel"
                                                        value={customerPhone}
                                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                                        className="h-12 border-2 border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl"
                                                        placeholder="Enter your phone number"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col sm:flex-row gap-3">
                                            <Button
                                                onClick={() => setCurrentStep(3)}
                                                variant="outline"
                                                className="border-2 border-gray-300 hover:bg-gray-50 h-12 px-8"
                                            >
                                                <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                            </Button>
                                            <Button
                                                onClick={() => submitMutation.mutate()}
                                                disabled={submitMutation.isPending || !customerName || !customerPhone}
                                                className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white h-12 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {submitMutation.isPending ? "Submitting..." : totals.finalAmount > 0 ? "Submit Order" : "Submit (Free)"}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Step 5: Success */}
                        {currentStep === 5 && (
                            <div className="max-w-2xl mx-auto">
                                <Card className="shadow-2xl border-0 overflow-hidden">
                                    <CardContent className="p-8 md:p-12 text-center">
                                        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                            <CheckCircle className="w-16 h-16 text-green-600" />
                                        </div>
                                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                            All Set! 🎉
                                        </h2>
                                        <p className="text-gray-600 text-lg mb-6">
                                            Your preferences for <strong>{specialPersonName}</strong> have been saved!
                                        </p>
                                        <p className="text-gray-700 mb-8">
                                            Event Date: <strong className="text-purple-600">
                                                {new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric'
                                                })}
                                            </strong>
                                        </p>

                                        {totals.finalAmount > 0 ? (
                                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-8 border-2 border-purple-200">
                                                <p className="text-gray-700 mb-4 text-lg">Amount to Pay</p>
                                                <div className="flex items-center justify-center gap-3 mb-4">
                                                    <IndianRupee className="w-10 h-10 text-purple-600" />
                                                    <span className="text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">{totals.finalAmount}</span>
                                                </div>
                                                <p className="text-sm text-gray-600">Please complete payment at the venue</p>
                                            </div>
                                        ) : (
                                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-8 border-2 border-green-200">
                                                <p className="text-green-700 font-semibold text-2xl mb-2">
                                                    ✨ Everything covered with your credits! ✨
                                                </p>
                                                <p className="text-gray-600">No payment needed</p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </div>

                    {/* Sidebar - Only show on steps 1-4 */}
                    {currentStep < 5 && (
                        <div className="w-80 hidden lg:block">
                            <OrderSidebar />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
