import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class ReservationService {
  constructor(
    @InjectModel('Reservation') private reservationModel: Model<any>,
    @InjectModel('Listing') private listingModel: Model<any>,
    @InjectModel('Passport') private passportModel: Model<any>,
    @InjectModel('Signature') private signatureModel: Model<any>
  ) {}

  async searchReservation(searchCode: string) {
    // Try searching with both code_confirmed and confirmation_code
    let reservation = await this.reservationModel
      .findOne({ code_confirmed: searchCode, status: { $ne: 'Deleted' } })
      .populate('listing_id')
      .exec();

    // If not found by code_confirmed, try by confirmation_code field
    if (!reservation) {
      reservation = await this.reservationModel
        .findOne({ confirmation_code: searchCode, status: { $ne: 'Deleted' } })
        .populate('listing_id')
        .exec();
    }

    if (!reservation) return null;

    const listing = reservation.listing_id;

    // Find all passports with matching confirmation_code
    const passports = await this.passportModel.find({ confirmation_code: searchCode }).exec();

    // Find signature for this confirmation code
    const signatureRecord = await this.signatureModel.findOne({ confirmation_code: searchCode }).exec();
    const signature_url = signatureRecord?.signature_url || null;

    return {
      status: "success",
      message: "reservation_found",
      data: {
        reservation: {
          allowed_video_call: listing?.allowed_video_call,
          reservation_date: reservation.reservation_date?.toISOString().replace('T', ' ').split('.')[0],
          code_confirmed: reservation.code_confirmed,
          reference: reservation.reference,
          guest_name: reservation.guest_name,
          check_in_date: reservation.check_in_date,
          check_out_date: reservation.check_out_date,
          signature_url: signature_url,
          passport_approved: reservation.passport_approved || false,
          allowed_representative: listing?.allowed_representatives?.length > 0 || false,
          need_passport_for_japanese: listing?.need_passport_for_japanese === 1 || false,
          number_of_guest: reservation.number_of_guests,
          label_number_of_guest: reservation.label_number_of_guests,
          passport_required_fields: listing?.passport_required_fields || {},
          passport_option: listing?.passport_option || 'optional'
        },
        listings: listing ? [{
          apartment_name: listing.apartment_name ?? null,
          room_num: listing.room_num ?? null
        }] : [],
        passports: passports.map(passport => ({
          id: passport.id,
          full_name: passport.full_name,
          gender: (passport.gender || '').toLowerCase(),
          occupation: passport.occupation,
          age: passport.age,
          phone_number: passport.phone_number,
          passport_no: passport.passport_no,
          country: passport.country,
          address: passport.address,
          previous_stay_location: passport.previous_stay_location,
          next_stay_location: passport.next_stay_location,
          passport_url: passport.passport_photo ?? passport.passport_url ?? null,
          selfie_photo: passport.selfie_photo
        }))
      }
    };
  }

  async createReservation(data: any) {
    try {
      // Use provided listing_id if present
      let listing_id = data.listing_id;
      if (!listing_id) {
        // Only create default listing if listing_id is NOT provided
        const defaultListing = await this.listingModel.create({
          apartment_name: 'Default Apartment',
          room_num: null,
          passport_option: 'optional',
          need_passport_for_japanese: 0,
          allowed_representatives: [],
          passport_required_fields: {
            full_name: false,
            gender: false,
            age: false,
            occupation: false,
            passport_no: false,
            country: false,
            address: false
          }
        });
        listing_id = defaultListing._id;
      }

      // Prepare reservation data with correct field names
      const reservationData = {
        ...data,
        listing_id,
        number_of_guests: data.number_of_guests ?? 1,
        label_number_of_guests: data.label_number_of_guests ?? `${data.number_of_guests ?? 1} Adult, 0 Child, 0 Infant`,
      };

      const reservation = await this.reservationModel.create(reservationData);
      return reservation.toObject();
    } catch (error) {
      console.error('[ReservationService] Error creating reservation:', error);
      console.error('[ReservationService] Error details:', error.message);
      console.error('[ReservationService] Error stack:', error.stack);
      return null;
    }
  }

  async cancelReservation(code_confirmed: string) {
    try {
      const result = await this.reservationModel.updateOne(
        { code_confirmed, status: 'Confirmed' },
        { status: 'Cancelled' }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('[ReservationService] Error cancelling reservation:', error);
      return false;
    }
  }

  async getAllReservations() {
    // Only return non-deleted reservations
    try {
      return await this.reservationModel
        .find({ status: { $ne: 'Deleted' } })
        .populate('listing_id')
        .populate('passport_ids')
        .exec();
    } catch (error) {
      console.error('[ReservationService] Error fetching reservations:', error);
      return [];
    }
  }

  async getCancelledReservations() {
    // Only return cancelled and non-deleted reservations
    try {
      return await this.reservationModel
        .find({ status: 'Cancelled' })
        .populate('listing_id')
        .populate('passport_ids')
        .exec();
    } catch (error) {
      console.error('[ReservationService] Error fetching cancelled reservations:', error);
      return [];
    }
  }

  async getInactiveReservations() {
    // Only return soft-deleted reservations
    try {
      return await this.reservationModel
        .find({ status: 'Deleted' })
        .populate('listing_id')
        .populate('passport_ids')
        .exec();
    } catch (error) {
      console.error('[ReservationService] Error fetching inactive reservations:', error);
      return [];
    }
  }

  // Method to link passport to reservation
  async linkPassportToReservation(code_confirmed: string, passport_id: string) {
    try {
      const result = await this.reservationModel.updateOne(
        { code_confirmed },
        { $addToSet: { passport_ids: passport_id } }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('[ReservationService] Error linking passport:', error);
      return false;
    }
  }

  // Create and link a passport to reservation by code_confirmed
  async linkPassportByCodeConfirmed(code_confirmed: string, passport_data: any) {
    try {
      // Create passport with code_confirmed field
      const passport = await this.passportModel.create({
        ...passport_data,
        code_confirmed
      });
      // Link passport to reservation
      await this.reservationModel.updateOne(
        { code_confirmed },
        { $addToSet: { passport_ids: passport._id } }
      );
      return true;
    } catch (error) {
      console.error('[ReservationService] Error linking passport by code_confirmed:', error);
      return false;
    }
  }

  // Get all passports linked to a reservation by code_confirmed
  async getPassportsByCodeConfirmed(code_confirmed: string) {
    try {
      // Find reservation by code_confirmed
      const reservation = await this.reservationModel
        .findOne({ code_confirmed })
        .populate('passport_ids')
        .exec();
      if (!reservation) return [];
      return reservation.passport_ids || [];
    } catch (error) {
      console.error('[ReservationService] Error fetching passports by code_confirmed:', error);
      return [];
    }
  }

  async getReservationById(id: string) {
    // Only return non-deleted reservations
    return await this.reservationModel
      .findOne({ _id: id, status: { $ne: 'Deleted' } })
      .populate('listing_id')
      .populate('passport_ids')
      .exec();
  }

  async updateReservation(id: string, update: any) {
    // Only update if not deleted
    return await this.reservationModel
      .findOneAndUpdate({ _id: id, status: { $ne: 'Deleted' } }, update, { new: true })
      .populate('listing_id')
      .populate('passport_ids')
      .exec();
  }

  async deleteReservation(id: string) {
    // Hard delete
    const result = await this.reservationModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  async softDeleteReservation(id: string) {
    // Soft delete: set status to 'Deleted'
    const reservation = await this.reservationModel.findById(id);
    if (!reservation) return null;
    if (reservation.status === 'Deleted') return false;
    const result = await this.reservationModel.updateOne(
      { _id: id },
      { $set: { status: 'Deleted' } }
    );
    return result.modifiedCount > 0;
  }

  // Method specifically for key-code endpoint that includes door_code
  async searchReservationWithDoorCode(searchCode: string) {
    // Use the same logic as searchReservation but include door_code in listings
    let reservation = await this.reservationModel
      .findOne({ code_confirmed: searchCode, status: { $ne: 'Deleted' } })
      .populate('listing_id')
      .exec();

    if (!reservation) {
      reservation = await this.reservationModel
        .findOne({ confirmation_code: searchCode, status: { $ne: 'Deleted' } })
        .populate('listing_id')
        .exec();
    }

    if (!reservation) return null;

    const listing = reservation.listing_id;
    const passports = await this.passportModel.find({ confirmation_code: searchCode }).exec();
    const signatureRecord = await this.signatureModel.findOne({ confirmation_code: searchCode }).exec();
    const signature_url = signatureRecord?.signature_url || null;

    return {
      status: "success",
      message: "reservation_found",
      data: {
        reservation: {
          allowed_video_call: reservation.allowed_video_call || true,
          reservation_date: reservation.reservation_date?.toISOString().replace('T', ' ').split('.')[0],
          code_confirmed: reservation.code_confirmed,
          reference: reservation.reference,
          guest_name: reservation.guest_name,
          check_in_date: reservation.check_in_date,
          check_out_date: reservation.check_out_date,
          signature_url: signature_url,
          passport_approved: reservation.passport_approved || false,
          allowed_representative: listing?.allowed_representatives?.length > 0 || false,
          need_passport_for_japanese: listing?.need_passport_for_japanese === 1 || false,
          number_of_guest: reservation.number_of_guests,
          label_number_of_guest: reservation.label_number_of_guests,
          passport_required_fields: listing?.passport_required_fields || {},
          passport_option: listing?.passport_option || 'optional'
        },
        listings: listing ? [{
          apartment_name: listing.apartment_name ?? null,
          room_num: listing.room_num ?? null,
          door_code: listing.door_code ?? null  // Include door_code for key-code endpoint
        }] : [],
        passports: passports.map(passport => ({
          id: passport.id,
          full_name: passport.full_name,
          gender: (passport.gender || '').toLowerCase(),
          occupation: passport.occupation,
          age: passport.age,
          phone_number: passport.phone_number,
          passport_no: passport.passport_no,
          country: passport.country,
          address: passport.address,
          previous_stay_location: passport.previous_stay_location,
          next_stay_location: passport.next_stay_location,
          passport_url: passport.passport_photo ?? passport.passport_url ?? null,
          selfie_photo: passport.selfie_photo
        }))
      }
    };
  }

  // Simple method to update passport approval status
  async updatePassportStatus(confirmationCode: string, approved: boolean) {
    try {
      console.log('[ReservationService] Updating passport status for confirmation code:', confirmationCode, 'to:', approved);
      
      // Find and update reservation with passport approval status
      const result = await this.reservationModel.updateOne(
        { 
          $or: [
            { code_confirmed: confirmationCode },
            { confirmation_code: confirmationCode }
          ],
          status: { $ne: 'Deleted' }
        },
        { 
          $set: { 
            passport_approved: approved 
          }
        }
      );
      
      console.log('[ReservationService] Update result:', result);
      
      if (result.modifiedCount > 0) {
        console.log('[ReservationService] Passport status updated successfully for:', confirmationCode);
        return true;
      } else {
        console.log('[ReservationService] No reservation found for:', confirmationCode);
        return false;
      }
    } catch (error) {
      console.error('[ReservationService] Error updating passport status:', error);
      return false;
    }
  }
}
