import { getCalendarClient } from './google';
import { storage } from './storage';
import { format, parseISO } from 'date-fns';

interface SyncOptions {
  calendarId?: string;
  timeMin?: string;
  timeMax?: string;
}

interface ParsedBookingData {
  theatreName: string;
  customerName: string;
  guests: number;
  phone?: string;
  hasInvalidPhone?: boolean;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
  pending: number;
}

/**
 * Parse event summary and description to extract booking information
 * Supports both detailed multiline format and simple fallback format
 */
function parseEventToBooking(summary: string, description: string = '', validTheaterNames: string[] = []): ParsedBookingData | null {
  const fullText = (summary + '\n' + description).trim();


  try {
    // Try detailed multiline format first
    const lines = fullText.split('\n').map(line => line.trim()).filter(line => line);

    
    if (lines.length > 0) {
      // Theatre name from first token of first line
      let theatreName = lines[0].split(/\s+/)[0] || 'Screen-1';

      // Validate theater name against existing configuration
      if (validTheaterNames.length > 0) {
        const normalizedTheaterName = theatreName.toLowerCase().trim();
        const matchedTheater = validTheaterNames.find(t =>
          t.toLowerCase().trim() === normalizedTheaterName
        );

        if (!matchedTheater) {
          console.log(`Skipping event - theater name "${theatreName}" not found in valid theaters: ${validTheaterNames.join(', ')}`);
          return null;
        }

        // Use the exact case from configuration
        theatreName = matchedTheater;
      }
      
      let customerName = 'Walk-in';
      let guests = 2;
      let phone: string | undefined;
      let hasInvalidPhone = false;
      let cashAmount = 0;
      let upiAmount = 0;
      let pending = 0;
      
      // Parse through lines looking for patterns
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Look for guest count: "N guests"
        const guestMatch = line.match(/(\d+)\s*guests?/i);
        if (guestMatch) {
          guests = parseInt(guestMatch[1], 10);
        }
        
        // Look for phone number with comprehensive pattern matching
        let phoneMatch = line.match(/(?:^|\W)([\d\s\-\+\(\)]{7,20})(?:$|\W)/);

        // Fallback: look for any sequence of 7+ digits that could be a phone number
        if (!phoneMatch) {
          phoneMatch = line.match(/(\d{7,15})/);
        }

        if (phoneMatch) {
          let rawPhone = phoneMatch[1];

          // Comprehensive phone number normalization - apply ALL checks sequentially
          let cleanedPhone = rawPhone
            // Step 1: Remove all non-digit characters except +
            .replace(/[^0-9+]/g, '');

          // Step 2: Handle +91 prefix
          if (cleanedPhone.startsWith('+91')) {
            cleanedPhone = cleanedPhone.substring(3);
          } else if (cleanedPhone.startsWith('91') && cleanedPhone.length >= 12) {
            cleanedPhone = cleanedPhone.substring(2);
          }

          // Step 3: Remove leading zeros
          cleanedPhone = cleanedPhone.replace(/^0+/, '');

          // Step 4: Ensure we have exactly 10 digits
          if (cleanedPhone.length >= 10) {
            cleanedPhone = cleanedPhone.slice(-10);
          }

          // Step 5: Validate the final result
          if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
            phone = cleanedPhone;
            console.log(`Phone number parsed successfully: ${rawPhone} -> ${phone}`);
          } else {
            console.log(`Invalid phone number after parsing: ${rawPhone} -> ${cleanedPhone}`);
            if (cleanedPhone.length < 10) {
              console.log(`❌ that particular booking has uneven phone number please check that`);
            }
            phone = undefined; // Invalid phone number
            hasInvalidPhone = true; // Mark that an invalid phone was found
          }
        }
        
        // Look for customer name after "Booking:" with better handling of Paid: suffix
        if (line.toLowerCase().includes('booking:')) {
          const bookingMatch = line.match(/booking:\s*(.+?)(?:\s+paid\s*[::]|$)/i);
          if (bookingMatch) {
            customerName = bookingMatch[1].trim();
          }
        }
        
        // Enhanced parsing for inline format like "Bhavana Paid :750.00,pending:429" or "COSMOS Booking: Akhil Paid: 750.00, pending : 1019"
        // First try to extract customer name from "Booking: Name Paid:" format
        const bookingPaidMatch = line.match(/booking:\s*(.+?)\s+paid:/i);
        if (bookingPaidMatch) {
          customerName = bookingPaidMatch[1].trim();
        }
        
        // Look for pattern: Name + Paid/paid + amount + optional pending (for simpler formats)
        const inlinePaymentMatch = line.match(/^(.+?)\s+paid\s*[:\s]\s*(\d+(?:\.\d+)?)\s*(?:cash)?(?:[,\s]*pending\s*[:\s]\s*(\d+(?:\.\d+)?))?/i);
        if (inlinePaymentMatch) {
          const [, name, paidAmount, pendingAmount] = inlinePaymentMatch;
          // Only use the name from inline match if we haven't already found one from booking format
          if (name && name.trim().length > 1 && customerName === 'Walk-in') {
            customerName = name.trim();
          }
          const paid = parseFloat(paidAmount);
          if (line.toLowerCase().includes('cash')) {
            cashAmount = paid;
          } else {
            upiAmount = paid;
          }
          if (pendingAmount) {
            pending = parseFloat(pendingAmount);
          }
        } else {
          // Original separate line parsing for backward compatibility
          
          // Look for payments: "Paid: X cash", "Paid: X", "pending: Y"
          const cashMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)\s*cash/i);
          if (cashMatch) {
            cashAmount = parseFloat(cashMatch[1]);
          }
          
          const upiMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)(?!\s*cash)/i);
          if (upiMatch && !cashMatch) { // Only if not already matched as cash
            upiAmount = parseFloat(upiMatch[1]);
          }
          
          const pendingMatch = line.match(/pending\s*:\s*(\d+(?:\.\d+)?)/i);
          if (pendingMatch) {
            pending = parseFloat(pendingMatch[1]);
          }
        }
        
        // If we found "Paid" but no explicit customer name, look for name in nearby lines
        if (line.toLowerCase().includes('paid') && customerName === 'Walk-in') {
          // Look for customer name in previous lines
          for (let j = Math.max(0, i - 2); j < i; j++) {
            const prevLine = lines[j];
            if (!prevLine.toLowerCase().includes('booking:') && 
                !prevLine.match(/\d+\s*guests?/i) && 
                !prevLine.match(/\d{10}/) &&
                prevLine.length > 2) {
              customerName = prevLine.trim();
              break;
            }
          }
        }
      }


      const totalAmount = cashAmount + upiAmount + pending;
      
      // If we have meaningful data, return it
      if (totalAmount > 0 || guests > 0 || customerName !== 'Walk-in') {
        const result = {
          theatreName,
          customerName,
          guests,
          phone,
          hasInvalidPhone,
          cashAmount,
          upiAmount,
          totalAmount,
          pending
        };
        return result;
      }
    }
    
    // Fallback to simple format: "Theatre - X guests - Name (Phone)"
    const fallbackMatch = summary.match(/^(.+?)\s*-\s*(\d+)\s*guests?\s*-\s*(.+?)(?:\s*\(([\d\s\-\+]+)\))?$/i);
    if (fallbackMatch) {
      const [, theatre, guestCount, name, phoneStr] = fallbackMatch;
      let phone = undefined;
      let hasInvalidPhone = false;
      if (phoneStr) {
        // Comprehensive phone number normalization for fallback parsing
        let cleanedPhone = phoneStr
          // Step 1: Remove all non-digit characters except +
          .replace(/[^0-9+]/g, '');

        // Step 2: Handle +91 prefix
        if (cleanedPhone.startsWith('+91')) {
          cleanedPhone = cleanedPhone.substring(3);
        } else if (cleanedPhone.startsWith('91') && cleanedPhone.length >= 12) {
          cleanedPhone = cleanedPhone.substring(2);
        }

        // Step 3: Remove leading zeros
        cleanedPhone = cleanedPhone.replace(/^0+/, '');

        // Step 4: Ensure we have exactly 10 digits
        if (cleanedPhone.length >= 10) {
          cleanedPhone = cleanedPhone.slice(-10);
        }

        // Step 5: Validate the final result
        if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
          phone = cleanedPhone;
          console.log(`Fallback phone number parsed successfully: ${phoneStr} -> ${phone}`);
        } else {
          console.log(`Invalid fallback phone number: ${phoneStr} -> ${cleanedPhone}`);
          if (cleanedPhone.length < 10) {
            console.log(`❌ that particular booking has uneven phone number please check that`);
          }
          phone = undefined; // Invalid phone number
          hasInvalidPhone = true; // Mark that an invalid phone was found
        }
      }
      
      return {
        theatreName: theatre.trim(),
        customerName: name.trim(),
        guests: parseInt(guestCount, 10),
        phone: phone && phone.length === 10 ? phone : undefined,
        hasInvalidPhone,
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing event to booking:', error);
    return null;
  }
}

/**
 * Compute booking date and time slot from event start/end times
 * Treats timeslot as string to avoid timezone conversion issues in production
 */
function computeBookingDateTime(startTime: string, endTime: string): { bookingDate: string; timeSlot: string } {
  const start = parseISO(startTime);
  const end = parseISO(endTime);

  // Format date in IST timezone for consistency
  const bookingDate = format(start, 'yyyy-MM-dd', { timeZone: 'Asia/Calcutta' });

  // Keep timeslot as simple string format without timezone conversion to avoid production issues
  const startTimeStr = start.toISOString().substring(11, 16); // HH:MM format from ISO string
  const endTimeStr = end.toISOString().substring(11, 16); // HH:MM format from ISO string
  const timeSlot = `${startTimeStr}-${endTimeStr}`;

  return { bookingDate, timeSlot };
}

/**
 * Check if sync is enabled in integration settings
 */
async function isSyncEnabled(): Promise<boolean> {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.calendarSyncEnabled !== false;
  } catch (error) {
    console.error('Error checking sync settings:', error);
    return true; // Default to enabled if we can't read settings
  }
}

/**
 * Get sync window from config or use default
 */
async function getSyncWindowDays(): Promise<number> {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.syncWindowDays || 30;
  } catch (error) {
    console.error('Error getting sync window:', error);
    return 30; // Default to 30 days
  }
}

/**
 * Test parsing function with various formats for validation
 */
export function testEventParsing() {
  const testCases = [
    // Detailed multiline format
    {
      summary: 'Screen-1 - 4 guests',
      description: 'Booking: John Doe\nPaid: 500 cash\nPaid: 200\npending: 100\n9876543210',
      expected: {
        theatreName: 'Screen-1',
        customerName: 'John Doe',
        guests: 4,
        phone: '9876543210',
        cashAmount: 500,
        upiAmount: 200,
        totalAmount: 800,
        pending: 100
      }
    },
    // Simple fallback format
    {
      summary: 'Theatre-2 - 6 guests - Jane Smith (98765-43210)',
      description: '',
      expected: {
        theatreName: 'Theatre-2',
        customerName: 'Jane Smith',
        guests: 6,
        phone: '9876543210',
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    },
    // Multiline with name near paid
    {
      summary: 'Screen-3',
      description: '8 guests\nAlex Johnson\nPaid: 1200',
      expected: {
        theatreName: 'Screen-3',
        customerName: 'Alex Johnson',
        guests: 8,
        phone: undefined,
        cashAmount: 0,
        upiAmount: 1200,
        totalAmount: 1200,
        pending: 0
      }
    },
    // Inline payment format with pending
    {
      summary: 'DREAM',
      description: '2 guests\nBhavana Paid :750.00,pending:429\n7619447949',
      expected: {
        theatreName: 'DREAM',
        customerName: 'Bhavana',
        guests: 2,
        phone: '7619447949',
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1179,
        pending: 429
      }
    },
    // COSMOS Booking format with Akhil
    {
      summary: 'COSMOS',
      description: '2 guests\nCOSMOS Booking: Akhil Paid: 750.00, pending : 1019\n+91 861-8475181',
      expected: {
        theatreName: 'COSMOS',
        customerName: 'Akhil',
        guests: 2,
        phone: '8618475181',
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1769,
        pending: 1019
      }
    },
    // Test case for the problematic phone number
    {
      summary: 'TEST',
      description: '1 guest\nTest User\n+91 0962050-9390',
      expected: {
        theatreName: 'TEST',
        customerName: 'Test User',
        guests: 1,
        phone: '9620509390',
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    }
  ];

  console.log('\n=== Testing Calendar Event Parsing ===');
  let passed = 0;
  let failed = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const result = parseEventToBooking(testCase.summary, testCase.description, ['DREAM', 'COSMOS', 'Screen-1', 'Screen-2', 'Screen-3', 'Theatre-2']);
    
    console.log(`\nTest Case ${i + 1}:`);
    console.log('Input:', { summary: testCase.summary, description: testCase.description });
    console.log('Expected:', testCase.expected);
    console.log('Result:', result);
    
    if (result) {
      const isMatch = 
        result.theatreName === testCase.expected.theatreName &&
        result.customerName === testCase.expected.customerName &&
        result.guests === testCase.expected.guests &&
        result.phone === testCase.expected.phone &&
        Math.abs(result.cashAmount - testCase.expected.cashAmount) < 0.01 &&
        Math.abs(result.upiAmount - testCase.expected.upiAmount) < 0.01 &&
        Math.abs(result.totalAmount - testCase.expected.totalAmount) < 0.01 &&
        Math.abs(result.pending - testCase.expected.pending) < 0.01;
      
      if (isMatch) {
        console.log('✅ PASSED');
        passed++;
      } else {
        console.log('❌ FAILED');
        failed++;
      }
    } else {
      console.log('❌ FAILED - No result returned');
      failed++;
    }
  }

  console.log(`\n=== Test Results: ${passed}/${testCases.length} passed ===\n`);
  return { passed, failed, total: testCases.length };
}

/**
 * Main sync function: fetch events from Google Calendar and create/update bookings
 */
export async function syncGoogleCalendarToBookings(options: SyncOptions = {}) {
  console.log('Starting Google Calendar sync with options:', options);

  // Check if sync is enabled
  if (!(await isSyncEnabled())) {
    return {
      ok: false,
      message: 'Calendar sync is disabled in integration settings',
      scanned: 0,
      created: 0,
      updated: 0
    };
  }

  // Get Google Calendar client
  const calendar = await getCalendarClient();
  if (!calendar) {
    throw new Error('Google Calendar client not available. Please authorize the application first.');
  }

  // Fetch existing theater names from configuration for validation
  let validTheaterNames: string[] = [];
  try {
    const config = await storage.getConfig();
    validTheaterNames = config.theatres || [];
    console.log('Valid theater names for validation:', validTheaterNames);
  } catch (error) {
    console.error('Error fetching theater configuration:', error);
    // Continue without validation if config fetch fails
  }

  // Set up time window [today, today + syncWindowDays]
  const today = new Date();
  const syncWindowDays = await getSyncWindowDays();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + syncWindowDays);

  const timeMin = options.timeMin || today.toISOString();
  const timeMax = options.timeMax || endDate.toISOString();
  const calendarId = options.calendarId || 'primary';

  console.log(`Fetching events from ${timeMin} to ${timeMax} for calendar ${calendarId}`);
  
  try {
    // Fetch events from Google Calendar
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500 // Reasonable limit
    });
    
    const events = response.data.items || [];
    console.log(`Found ${events.length} events in calendar`);
    
    let scanned = 0;
    let created = 0;
    let updated = 0;
    
    for (const event of events) {
      if (!event.start?.dateTime || !event.end?.dateTime) {
        // Skip all-day events
        continue;
      }
      
      scanned++;
      
      const summary = event.summary || '';
      const description = event.description || '';


      // Parse event to booking data
      const bookingData = parseEventToBooking(summary, description, validTheaterNames);
      if (!bookingData) {
        console.log(`Skipping event "${summary}" - could not parse as booking or invalid theater name`);
        continue;
      }

      // Additional phone number validation - skip if phone exists but is invalid or if invalid phone was detected
      if ((bookingData.phone && !/^\d{10}$/.test(bookingData.phone)) || bookingData.hasInvalidPhone) {
        console.log(`❌ Skipping event "${summary}" - invalid phone number format`);
        console.log(`   Original description: ${description}`);
        if (bookingData.hasInvalidPhone) {
          console.log(`❌ that particular booking has uneven phone number please check that`);
        }
        console.log(`   Please update the phone number in your calendar event to a valid 10-digit format`);
        continue;
      }

      // Log successful phone parsing for debugging
      if (bookingData.phone) {
        console.log(`✅ Phone parsed successfully: ${bookingData.phone}`);
      }
      
      // Compute booking date and time slot
      const { bookingDate, timeSlot } = computeBookingDateTime(event.start.dateTime, event.end.dateTime);
      
      console.log(`Processing event: ${summary} -> ${bookingData.theatreName}, ${bookingData.customerName}, ${bookingData.guests} guests`);
      
      // Upsert logic: always upsert with specific rules
      let existingBooking = null;
      
      if (bookingData.phone) {
        existingBooking = await storage.getBookingByPhoneDateAndSlot(bookingData.phone, bookingDate, timeSlot);
      }
      
      if (existingBooking) {
        // Update existing booking with specific rules
        const updateData: any = { updatedAt: new Date().toISOString() };
        
        // Replace payment amounts if parsed
        if (bookingData.totalAmount > 0) {
          updateData.totalAmount = bookingData.totalAmount;
          updateData.cashAmount = bookingData.cashAmount;
          updateData.upiAmount = bookingData.upiAmount;
        }
        
        // Update guests if different
        if (bookingData.guests !== existingBooking.guests) {
          updateData.guests = bookingData.guests;
        }
        
        // Only overwrite customer name if existing is empty/generic
        const isGenericName = !existingBooking.customerName || 
          ['Walk-in', 'Guest', 'Customer'].includes(existingBooking.customerName.trim());
        if (isGenericName && bookingData.customerName !== 'Walk-in') {
          updateData.customerName = bookingData.customerName;
        }
        
        // Preserve phone if existing is present, otherwise use parsed phone
        if (!existingBooking.phoneNumber && bookingData.phone) {
          updateData.phoneNumber = bookingData.phone;
        }
        
        // Update theatre name if changed
        if (bookingData.theatreName !== existingBooking.theatreName) {
          updateData.theatreName = bookingData.theatreName;
        }
        
        // Only update if we have changes
        if (Object.keys(updateData).length > 1) { // More than just updatedAt
          await storage.updateBooking(existingBooking.id, updateData);
          updated++;
          console.log(`Updated booking ${existingBooking.id} for ${bookingData.customerName}`);
        }
      } else {
        // Create new booking
        const newBooking = await storage.createBooking({
          theatreName: bookingData.theatreName,
          timeSlot,
          guests: bookingData.guests,
          customerName: bookingData.customerName,
          phoneNumber: bookingData.phone || null,
          totalAmount: bookingData.totalAmount,
          cashAmount: bookingData.cashAmount,
          upiAmount: bookingData.upiAmount,
          snacksAmount: 0,
          snacksCash: 0,
          snacksUpi: 0,
          bookingDate,
          isEighteenPlus: true,
          visited: true,
          repeatCount: 0,
          createdBy: null, // System-generated
        });
        
        created++;
        console.log(`Created new booking ${newBooking.id} for ${bookingData.customerName}`);
      }
    }
    
    console.log(`Sync completed: scanned ${scanned}, created ${created}, updated ${updated}`);
    
    return {
      ok: true,
      scanned,
      created,
      updated,
      message: `Sync completed successfully`
    };
    
  } catch (error) {
    console.error('Error during calendar sync:', error);
    throw error;
  }
}
