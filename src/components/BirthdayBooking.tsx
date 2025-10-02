import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { CalendarIcon, Clock, Gift, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Calendar } from "./ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Textarea } from "./ui/textarea";

interface DiningTable {
  id: string;
  table_number: string;
  capacity: number;
  location: string;
  is_available: boolean;
}

interface BirthdayBookingProps {
  onBookingComplete?: () => void;
}

export const BirthdayBooking = ({ onBookingComplete }: BirthdayBookingProps) => {
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState("");
  const [partySize, setPartySize] = useState("");
  const [selectedTable, setSelectedTable] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [availableTables, setAvailableTables] = useState<DiningTable[]>([]);
  const [reservationFee, setReservationFee] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedDate && partySize) {
      fetchAvailableTables();
      calculateReservationFee();
    }
  }, [selectedDate, partySize]);

  const fetchAvailableTables = async () => {
    if (!selectedDate || !partySize) return;

    try {
      const { data, error } = await supabase
        .from('dining_tables')
        .select('*')
        .gte('capacity', parseInt(partySize))
        .eq('is_available', true)
        .order('capacity');

      if (error) throw error;
      setAvailableTables(data || []);
    } catch (error) {
      console.error('Error fetching tables:', error);
    }
  };

  const calculateReservationFee = () => {
    const size = parseInt(partySize);
    if (size >= 8) {
      setReservationFee(500); // ₹500 for large parties
    } else if (size >= 6) {
      setReservationFee(300); // ₹300 for medium parties
    } else {
      setReservationFee(200); // ₹200 for small parties
    }
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 12; hour <= 20; hour++) {
      for (let minute of [0, 30]) {
        const time = new Date();
        time.setHours(hour, minute, 0, 0);
        slots.push(time.toISOString());
      }
    }
    return slots;
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedDate || !selectedTime || !partySize || !selectedTable) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        toast({
          title: "Error",
          description: "You must be signed in to make a reservation",
          variant: "destructive",
        });
        return;
      }

      // Create table reservation
      const { data: reservation, error: reservationError } = await supabase
        .from('table_reservations')
        .insert({
          table_id: selectedTable,
          user_id: user.id,
          reservation_date: selectedDate.toISOString().split('T')[0],
          reservation_time: selectedTime.split('T')[1].substring(0, 5),
          party_size: parseInt(partySize),
          special_occasion: 'Birthday Party',
          special_requests: specialRequests || null,
          status: 'pending',
          total_amount: reservationFee,
          duration_hours: 3, // 3 hours for birthday parties
        })
        .select()
        .single();

      if (reservationError) throw reservationError;

      toast({
        title: "Reservation Requested!",
        description: "Your birthday party reservation has been submitted. We'll confirm within 2 hours.",
      });

      // Reset form
      setSelectedDate(undefined);
      setSelectedTime("");
      setPartySize("");
      setSelectedTable("");
      setSpecialRequests("");
      setReservationFee(0);

      if (onBookingComplete) {
        onBookingComplete();
      }
    } catch (error) {
      console.error('Error creating reservation:', error);
      toast({
        title: "Error",
        description: "Failed to create reservation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const timeSlots = generateTimeSlots();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gift className="h-5 w-5" />
          Birthday Party Booking
        </CardTitle>
        <CardDescription>
          Reserve a special table for your birthday celebration
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Date Selection */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Select Date *
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date() || date > new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Party Size */}
          <div className="space-y-2">
            <Label htmlFor="party-size" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Party Size *
            </Label>
            <Select value={partySize} onValueChange={setPartySize}>
              <SelectTrigger>
                <SelectValue placeholder="Number of guests" />
              </SelectTrigger>
              <SelectContent>
                {[2, 4, 6, 8, 10, 12, 15, 20].map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size} guests
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Time Selection */}
          {selectedDate && partySize && (
            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Preferred Time *
              </Label>
              <select
                id="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              >
                <option value="">Select a time</option>
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {formatTime(slot)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Table Selection */}
          {selectedDate && partySize && selectedTime && availableTables.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="table" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Select Table *
              </Label>
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a table" />
                </SelectTrigger>
                <SelectContent>
                  {availableTables.map((table) => (
                    <SelectItem key={table.id} value={table.id}>
                      Table {table.table_number} - {table.capacity} seats ({table.location})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Special Requests */}
          <div className="space-y-2">
            <Label htmlFor="requests">Special Requests (Optional)</Label>
            <Textarea
              id="requests"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Any special decorations, cake arrangements, or other requests..."
              rows={3}
            />
          </div>

          {/* Reservation Fee Display */}
          {reservationFee > 0 && (
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-yellow-800">Reservation Fee</h4>
                  <p className="text-sm text-yellow-600">
                    This fee will be deducted from your final bill
                  </p>
                </div>
                <Badge variant="secondary" className="text-lg">
                  ₹{reservationFee}
                </Badge>
              </div>
            </div>
          )}

          {/* Birthday Package Info */}
          <div className="bg-pink-50 p-4 rounded-lg">
            <h4 className="font-medium text-pink-800 mb-2">Birthday Package Includes:</h4>
            <ul className="text-sm text-pink-700 space-y-1">
              <li>• Special table decoration</li>
              <li>• Birthday song on arrival</li>
              <li>• Complimentary dessert</li>
              <li>• 3-hour reservation</li>
              <li>• Priority service</li>
            </ul>
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full" 
            size="lg"
            disabled={loading || !selectedDate || !selectedTime || !partySize || !selectedTable}
          >
            {loading ? "Creating Reservation..." : `Request Reservation - ₹${reservationFee}`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
