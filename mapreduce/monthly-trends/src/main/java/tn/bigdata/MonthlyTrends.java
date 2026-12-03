
package tn.bigdata;

import java.io.IOException;
import java.util.Locale;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.apache.hadoop.conf.Configuration;
import org.apache.hadoop.fs.Path;
import org.apache.hadoop.io.LongWritable;
import org.apache.hadoop.io.Text;
import org.apache.hadoop.mapreduce.Job;
import org.apache.hadoop.mapreduce.Mapper;
import org.apache.hadoop.mapreduce.Reducer;
import org.apache.hadoop.mapreduce.lib.input.FileInputFormat;
import org.apache.hadoop.mapreduce.lib.output.FileOutputFormat;

public class MonthlyTrends {

    // Format attendu : YYYY-MM
    private static final Pattern MONTH_PATTERN =
            Pattern.compile("\\d{4}-(0[1-9]|1[0-2])");

    // ==================================================
    // MAPPER
    // ==================================================

    public static class MonthlyMapper
            extends Mapper<LongWritable, Text, Text, Text> {

        private final ObjectMapper jsonMapper = new ObjectMapper();

        private final Text monthKey = new Text();
        private final Text reviewData = new Text();

        @Override
        protected void map(
                LongWritable key,
                Text value,
                Context context
        ) throws IOException, InterruptedException {

            try {
                JsonNode review = jsonMapper.readTree(value.toString());

                JsonNode monthNode = review.get("month");
                JsonNode ratingNode = review.get("rating");

                if (monthNode == null || ratingNode == null
                        || monthNode.isNull() || ratingNode.isNull()) {
                    return;
                }

                if (!ratingNode.isNumber()) {
                    return;
                }

                String month = monthNode.asText().trim();
                double rating = ratingNode.asDouble();

                // Verifier le mois et la note
                if (!MONTH_PATTERN.matcher(month).matches()
                        || rating < 1
                        || rating > 5
                        || Double.isNaN(rating)
                        || Double.isInfinite(rating)) {
                    return;
                }

                String sentiment;

                if (rating <= 2) {
                    sentiment = "NEGATIVE";
                } else if (rating == 3) {
                    sentiment = "NEUTRAL";
                } else {
                    sentiment = "POSITIVE";
                }

                // Format : rating,sentiment
                monthKey.set(month);
                reviewData.set(rating + "," + sentiment);

                context.write(monthKey, reviewData);

            } catch (Exception e) {
                // Ignorer les enregistrements JSON invalides
            }
        }
    }

    // ==================================================
    // REDUCER
    // ==================================================

    public static class MonthlyReducer
            extends Reducer<Text, Text, Text, Text> {

        @Override
        protected void reduce(
                Text month,
                Iterable<Text> values,
                Context context
        ) throws IOException, InterruptedException {

            long reviewCount = 0;

            long positiveCount = 0;
            long neutralCount = 0;
            long negativeCount = 0;

            double ratingSum = 0.0;

            for (Text value : values) {

                String[] parts = value.toString().split(",", -1);

                if (parts.length != 2) {
                    continue;
                }

                double rating;

                try {
                    rating = Double.parseDouble(parts[0]);
                } catch (NumberFormatException e) {
                    continue;
                }

                if (rating < 1 || rating > 5
                        || Double.isNaN(rating)
                        || Double.isInfinite(rating)) {
                    continue;
                }

                String sentiment = parts[1];

                reviewCount++;
                ratingSum += rating;

                if ("POSITIVE".equals(sentiment)) {
                    positiveCount++;
                } else if ("NEUTRAL".equals(sentiment)) {
                    neutralCount++;
                } else if ("NEGATIVE".equals(sentiment)) {
                    negativeCount++;
                }
            }

            if (reviewCount > 0) {

                double averageRating = ratingSum / reviewCount;

                String result =
                        reviewCount + "\t" +
                        String.format(
                                Locale.US,
                                "%.4f",
                                averageRating
                        ) + "\t" +
                        positiveCount + "\t" +
                        neutralCount + "\t" +
                        negativeCount;

                context.write(
                        month,
                        new Text(result)
                );
            }
        }
    }

    // ==================================================
    // MAIN
    // ==================================================

    public static void main(String[] args) throws Exception {

        if (args.length != 2) {

            System.err.println(
                    "Usage: MonthlyTrends <input_path> <output_path>"
            );

            System.exit(1);
        }

        Configuration conf = new Configuration();

        Job job = Job.getInstance(
                conf,
                "Monthly Trends"
        );

        job.setJarByClass(MonthlyTrends.class);

        job.setMapperClass(MonthlyMapper.class);
        job.setReducerClass(MonthlyReducer.class);

        job.setMapOutputKeyClass(Text.class);
        job.setMapOutputValueClass(Text.class);

        job.setOutputKeyClass(Text.class);
        job.setOutputValueClass(Text.class);

        // Un seul reducer pour produire les resultats mensuels
        job.setNumReduceTasks(1);

        FileInputFormat.addInputPath(
                job,
                new Path(args[0])
        );

        FileOutputFormat.setOutputPath(
                job,
                new Path(args[1])
        );

        System.exit(
                job.waitForCompletion(true) ? 0 : 1
        );
    }
}
