
package tn.bigdata;

import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.apache.hadoop.conf.Configuration;
import org.apache.hadoop.fs.Path;
import org.apache.hadoop.io.IntWritable;
import org.apache.hadoop.io.Text;
import org.apache.hadoop.mapreduce.Job;
import org.apache.hadoop.mapreduce.Mapper;
import org.apache.hadoop.mapreduce.Reducer;
import org.apache.hadoop.mapreduce.lib.input.FileInputFormat;
import org.apache.hadoop.mapreduce.lib.output.FileOutputFormat;

public class WordFrequency {

    public static class WordMapper
            extends Mapper<Object, Text, Text, IntWritable> {

        private final ObjectMapper jsonMapper = new ObjectMapper();

        private static final Pattern WORD_PATTERN =
                Pattern.compile("[\\p{L}\\p{N}]+");

        private static final Set<String> STOP_WORDS = new HashSet<>(
                Arrays.asList(
                        "the", "a", "an", "and", "or", "but",
                        "if", "while", "is", "am", "are", "was",
                        "were", "be", "been", "being",
                        "it", "its", "this", "that", "these", "those",
                        "i", "me", "my", "mine", "we", "our", "ours",
                        "you", "your", "yours", "he", "him", "his",
                        "she", "her", "hers", "they", "them", "their",
                        "theirs", "who", "whom", "what", "which",
                        "to", "of", "in", "on", "at", "for", "from",
                        "with", "by", "as", "about", "into", "onto",
                        "up", "down", "out", "off", "over", "under",
                        "after", "before", "between", "through",
                        "during", "without", "within",
                        "can", "could", "would", "should", "will",
                        "shall", "may", "might", "must",
                        "do", "does", "did", "doing",
                        "have", "has", "had", "having",
                        "there", "here", "then", "than", "when",
                        "where", "why", "how",
                        "all", "any", "both", "each", "few",
                        "more", "most", "other", "some", "such",
                        "very", "just", "also", "only", "own",
                        "same", "so", "too", "because",
                        "once", "again", "further",
                        "don", "doesn", "didn", "isn", "aren",
                        "wasn", "weren", "hasn", "haven", "hadn",
                        "wouldn", "couldn", "shouldn",
                        "ll", "ve", "re", "s", "d", "m", "t",
                        "o"
                )
        );

        private final Text outputKey = new Text();
        private final IntWritable outputValue = new IntWritable(1);

        @Override
        protected void map(
                Object key,
                Text value,
                Context context
        ) throws IOException, InterruptedException {

            JsonNode review;

            try {
                review = jsonMapper.readTree(value.toString());
            } catch (Exception e) {
                return;
            }

            String productId = review.path("parent_asin").asText("");

            if (productId.trim().isEmpty()) {
                return;
            }

            String title = review.path("title").asText("");
            String text = review.path("text").asText("");

            String content = (title + " " + text)
                    .toLowerCase(Locale.ROOT);

            Matcher matcher = WORD_PATTERN.matcher(content);

            while (matcher.find()) {

                String word = matcher.group();

                // Ignorer les mots inutiles
                if (STOP_WORDS.contains(word)) {
                    continue;
                }

                outputKey.set(productId + "\t" + word);
                context.write(outputKey, outputValue);
            }
        }
    }

    public static class WordReducer
            extends Reducer<Text, IntWritable, Text, IntWritable> {

        private final IntWritable result = new IntWritable();

        @Override
        protected void reduce(
                Text key,
                Iterable<IntWritable> values,
                Context context
        ) throws IOException, InterruptedException {

            int sum = 0;

            for (IntWritable value : values) {
                sum += value.get();
            }

            result.set(sum);
            context.write(key, result);
        }
    }

    public static void main(String[] args) throws Exception {

        if (args.length != 2) {
            System.err.println(
                    "Usage: WordFrequency <input> <output>"
            );
            System.exit(2);
        }

        Configuration conf = new Configuration();

        Job job = Job.getInstance(
                conf,
                "Word Frequency per Product"
        );

        job.setJarByClass(WordFrequency.class);

        job.setMapperClass(WordMapper.class);
        job.setReducerClass(WordReducer.class);

        job.setMapOutputKeyClass(Text.class);
        job.setMapOutputValueClass(IntWritable.class);

        job.setOutputKeyClass(Text.class);
        job.setOutputValueClass(IntWritable.class);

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
