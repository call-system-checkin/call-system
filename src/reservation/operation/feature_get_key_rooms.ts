export class FeatureGetKeyRooms {
    static getKeyRooms(reservation: any): string[] {
        // Assuming reservation has a field 'rooms' which is an array of room objects
        if (!reservation || !Array.isArray(reservation.rooms)) {
            return [];
        }
        return reservation.rooms.map((room: any) => room.key);
    }

    static getKeyCodesResponse(data: any): any {
        if (!data || !data.reservation) {
            return {
                status: "error",
                message: "reservation_not_found",
                data: null
            };
        }

        const reservation = data.reservation;
        
        // Check if passport is approved first - CRITICAL SECURITY CHECK
        if (reservation.passport_approved !== true) {
            console.log('[FeatureGetKeyRooms] Passport not approved for reservation:', reservation.code_confirmed);
            return {
                status: "error",
                message: "passport_not_approved",
                data: {
                    passport_approved: reservation.passport_approved || false,
                    message: "Passport must be approved by operator before accessing room keys",
                    confirmation_code: reservation.code_confirmed
                }
            };
        }

        const listings = data.listings || [];

        // Extract check-in and check-out dates
        const checkInDate = reservation.check_in_date ? 
            (reservation.check_in_date instanceof Date ? 
                reservation.check_in_date.toISOString().split('T')[0] : 
                reservation.check_in_date) : null;
        
        const checkOutDate = reservation.check_out_date ? 
            (reservation.check_out_date instanceof Date ? 
                reservation.check_out_date.toISOString().split('T')[0] : 
                reservation.check_out_date) : null;

        // Extract room keys from rooms array or listing data
        let keys: any[] = [];

        if (listings.rooms && Array.isArray(listings.rooms)) {
            keys = listings.rooms.map((room: any) => ({
                room_number:  room.number || 'N/A',
                door_code: room.door_code ||     'N/A'
            }));
        } else if (listings.length > 0) {
            // Get room info from listings array
            keys = listings.map((listing: any) => {
                console.log('[FeatureGetKeyRooms] Listing data:', listing);
                return {
                    room_number: listing.room_num || 'N/A',
                    door_code: listing.door_code || 'N/A'
                };
            });
        } else if (reservation.listing_id) {
            // Fallback: get from populated listing_id
            const listing = reservation.listing_id;
            console.log('[FeatureGetKeyRooms] Fallback listing data:', listing);
            if (listing.room_num) {
                keys.push({
                    room_number: listing.room_num,
                    door_code: listing.door_code || 'N/A'
                });
            }
        }

        console.log('[FeatureGetKeyRooms] Passport approved, returning room keys for:', reservation.code_confirmed);
        
        return {
            status: "success",
            message: "room_keys_retrieved",
            data: {
                check_in_date: checkInDate,
                check_out_date: checkOutDate,
                passport_approved: true,
                confirmation_code: reservation.code_confirmed,
                keys: keys
            }
        };
    }
}