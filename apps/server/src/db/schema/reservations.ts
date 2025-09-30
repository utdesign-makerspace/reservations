import { boolean, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/relations";
import { organization } from "./auth";

// TODO: write a background task process to sync stuff from ics into db tables
export const location = pgTable("location", {
	id: serial("id").primaryKey(),
	name: text("name").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
	icalendarURL: text("icalendar_url").notNull(),
});

export const reservation = pgTable("reservation", {
	id: serial("id").primaryKey(),
	// Organization could be null if this event comes from Google Calendar
	organizationId: text("organization_id").references(() => organization.id),
	displayName: text("display_name"),
});

export const reservationRelations = relations(reservation, ({ one, many }) => ({
	organization: one(organization, {
		fields: [reservation.organizationId],
		references: [organization.id],
	}),
	details: many(reservationDetail),
}));

export const reservationDetail = pgTable("reservation_detail", {
	id: serial("id").primaryKey(),
	reservationId: text("reservation_id").notNull(),
	recurrenceRule: text("recurrence_rule").notNull(),
	revisionTime: timestamp("revision_time").defaultNow().notNull(),
	creatorId: text("created_id").notNull(),
});

export const reservationDetailRelations = relations(
	reservationDetail,
	({ one, many }) => ({
		reservation: one(reservation, {
			fields: [reservationDetail.reservationId],
			references: [reservation.id],
		}),
		locations: many(reservationDetailLocation),
		reviews: one(reservationDetailReview, {
			fields: [reservationDetail.id],
			references: [reservationDetailReview.reservationDetailId],
		}),
	}),
);

export const reservationDetailLocation = pgTable(
	"reservation_detail_location",
	{
		id: serial("id").primaryKey(),
		reservationDetailId: text("reservation_detail_id").notNull(),
		locationId: text("location_id").notNull(),
	},
);

export const reservationDetailLocationRelations = relations(
	reservationDetailLocation,
	({ one }) => ({
		reservationDetail: one(reservationDetail, {
			fields: [reservationDetailLocation.reservationDetailId],
			references: [reservationDetail.id],
		}),
		location: one(location, {
			fields: [reservationDetailLocation.locationId],
			references: [location.id],
		}),
	}),
);

export const reservationDetailReview = pgTable("reservation_detail_review", {
	id: serial("id").primaryKey(),
	reservationDetailId: text("reservation_detail_id").notNull(),
	reviewerId: text("reviewer_id").notNull(),
	reviewerMessage: text("reviewer_message"),
	accepted: boolean("accepted").notNull(),
});

export const reservationDetailInstances = pgTable(
	"reservation_detail_instance",
	{
		id: serial("id").primaryKey(),
		reservationDetailId: text("reservation_detail_id").notNull(),
		startTime: timestamp("start_time").notNull(),
		endTime: timestamp("end_time").notNull(),
	},
);
