import mongoose from 'mongoose';

const ticketCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Ticket category name is required'],
    trim: true,
    maxlength: [80, 'Ticket category name cannot exceed 80 characters'],
  },
  standLabel: {
    type: String,
    trim: true,
    default: '',
  },
  perks: {
    type: String,
    trim: true,
    default: '',
  },
  price: {
    type: Number,
    required: [true, 'Ticket price is required'],
    min: [0, 'Ticket price cannot be negative'],
  },
  totalQuantity: {
    type: Number,
    required: [true, 'Total ticket quantity is required'],
    min: [0, 'Total ticket quantity cannot be negative'],
    validate: {
      validator: Number.isInteger,
      message: 'Total ticket quantity must be an integer',
    },
  },
  availableQuantity: {
    type: Number,
    required: [true, 'Available ticket quantity is required'],
    min: [0, 'Available ticket quantity cannot be negative'],
    validate: [
      {
        validator: Number.isInteger,
        message: 'Available ticket quantity must be an integer',
      },
      {
        validator(value) {
          return value <= this.totalQuantity;
        },
        message: 'Available quantity cannot exceed total quantity',
      },
    ],
  },
});

const participantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Participant or team name is required'],
      trim: true,
    },
    shortCode: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 10,
      default: '',
    },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [200, 'Event title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Event slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    sport: {
      type: String,
      required: [true, 'Sport is required'],
      trim: true,
      lowercase: true,
      index: true,
    },
    league: {
      type: String,
      trim: true,
      default: '',
    },
    participants: {
      type: [participantSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one participating team or participant is required',
      },
    },
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Venue',
      required: [true, 'Venue reference is required'],
      index: true,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date and time are required'],
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'live', 'completed', 'cancelled'],
        message: 'Status must be upcoming, live, completed, or cancelled',
      },
      default: 'upcoming',
      index: true,
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one ticket category is required',
      },
    },
  },
  {
    timestamps: true,
  }
);

const Event = mongoose.model('Event', eventSchema);

export default Event;
