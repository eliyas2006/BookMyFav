import mongoose from 'mongoose';

const venueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Venue name is required'],
      trim: true,
      maxlength: [150, 'Venue name cannot exceed 150 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Stadium capacity is required'],
      min: [1, 'Stadium capacity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Stadium capacity must be an integer',
      },
    },
  },
  {
    timestamps: true,
  }
);

venueSchema.index({ name: 1, city: 1 }, { unique: true });

const Venue = mongoose.model('Venue', venueSchema);

export default Venue;
